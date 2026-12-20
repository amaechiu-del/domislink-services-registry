#!/usr/bin/env python3
"""Unauthenticated, read-only recovery probes. Never a production acceptance gate."""
import json
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener

ISSUER = "https://sso.domislink.com"
STUDIO = "https://studio.domislink.com"
HIGH_SCHOOL = "https://highschool-staging.domislink.com"
MAX_BODY = 256 * 1024


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def fetch(url, method="GET", headers=None):
    request = Request(url, method=method, headers={"User-Agent": "DomisLink-DUIS-Recovery-Probe/1",
                                                   **(headers or {})})
    opener = build_opener(ProxyHandler({}), NoRedirect())
    try:
        response = opener.open(request, timeout=15)
    except HTTPError as exc:
        response = exc
    except (URLError, OSError, TimeoutError):
        return None, {}, b""
    try:
        with response:
            body = response.read(MAX_BODY + 1)
            if len(body) > MAX_BODY:
                return response.code, response.headers, b""
            return response.code, response.headers, body
    except (URLError, OSError, TimeoutError):
        return None, {}, b""


def observation(status, detail, code=None):
    result = {"status": status, "detail": detail}
    if code is not None:
        result["httpStatus"] = code
    return result


def discovery_check(response):
    code, headers, body = response
    if code != 200:
        return observation("pending" if code is None else "fail", "Discovery not HTTP 200", code)
    try:
        metadata = json.loads(body)
        valid = (isinstance(metadata, dict) and metadata.get("issuer") == ISSUER
                 and all(isinstance(metadata.get(k), str) and
                         metadata[k].startswith(ISSUER + "/") for k in
                         ("authorization_endpoint", "token_endpoint", "jwks_uri")))
    except (ValueError, UnicodeError):
        valid = False
    return observation("pass" if valid else "fail", "Issuer and endpoint-origin check only", code)


def cors_check(response):
    code, headers, _ = response
    if code is None:
        return observation("pending", "No HTTPS response")
    allowed = headers.get("Access-Control-Allow-Origin") == STUDIO
    return observation("pass" if code in (200, 204) and allowed else "fail",
                       "Studio token-endpoint preflight only; not an OIDC login", code)


def access_check(response):
    code, headers, _ = response
    if code is None:
        return observation("pending", "Host unreachable; Access not verified")
    try:
        location = urlsplit(headers.get("Location", ""))
        access_redirect = (location.scheme == "https" and location.hostname is not None
                           and location.hostname.endswith(".cloudflareaccess.com")
                           and location.path.startswith("/cdn-cgi/access/login"))
    except ValueError:
        access_redirect = False
    if code == 302 and access_redirect:
        return observation("pass", "Access-style login redirect observed; owner policy and authenticated access pending", code)
    return observation("fail", "Expected unauthenticated Access login redirect absent", code)


def studio_check(response):
    code, headers, _ = response
    if code in (301, 302, 303, 307, 308):
        # Do not disclose query parameters, authorization state, cookies or follow redirects.
        try:
            location = headers.get("Location", "")
            destination = urlsplit(urljoin(STUDIO + "/", location))
            known_origin = (bool(location) and destination.scheme == "https" and
                            destination.netloc in ("studio.domislink.com", "sso.domislink.com"))
        except ValueError:
            known_origin = False
        return observation("pending" if known_origin else "fail",
                           "Studio/SSO redirect observed; sign-in and rendering unverified"
                           if known_origin else "Unexpected or missing redirect destination", code)
    return observation("pass" if code == 200 else "pending" if code is None else "fail",
                       "Homepage HTTP status only; rendering, sessions and version pending", code)


def probe(fetcher=fetch):
    # No cookies, bearer tokens, redirects, login attempts, or requests to DABO data endpoints.
    return {
        "scope": "public read-only HTTP observations",
        "hostedAcceptanceVerified": False,
        "productionReleaseAuthorizedByProbe": False,
        "studioHomepage": studio_check(fetcher(STUDIO + "/")),
        "ssoDiscovery": discovery_check(fetcher(ISSUER + "/.well-known/openid-configuration")),
        "ssoStudioPreflight": cors_check(fetcher(
            ISSUER + "/oauth/token", "OPTIONS",
            {"Origin": STUDIO, "Access-Control-Request-Method": "POST",
             "Access-Control-Request-Headers": "content-type"})),
        "highSchoolAccessRedirect": access_check(fetcher(HIGH_SCHOOL + "/health")),
        "studioOldSessionRejected": observation("pending", "Needs pre-rotation valid test session and fresh authenticated control"),
        "daboRouteContained": observation("pending", "Requires Cloudflare route inventory and controlled fallback evidence"),
        "ssoLogin": observation("pending", "Requires registered client and authenticated flow"),
        "highSchoolAuthorizedUser": observation("pending", "Requires verified owner-only Access policy and authenticated probe"),
    }


if __name__ == "__main__":
    print(json.dumps(probe(), indent=2))
