# Changelog

## [4.0.0](https://github.com/RetellAI/retell-client-js-sdk/compare/v3.0.4...v4.0.0) (2026-12-09)


### ⚠ BREAKING CHANGES

* RetellWebClient (the 2.x client) and the RetellClientOptions and StartCallConfig types are removed; use RetellClient.createWebCall(). Tokens from /v2/create-web-call no longer work. listen() and takeOver() reject on calls whose audio runs on LiveKit (many phone calls today); stay on 3.x for those.

### Features

* drop LiveKit support; only gateway (/v3) calls connect ([3d2989f](https://github.com/RetellAI/retell-client-js-sdk/commit/3d2989fcbec3d848eb90f86cbb27b8057ec0db78))


### Bug Fixes

* preserve 3.x gateway callers after retiring LiveKit ([61583d8](https://github.com/RetellAI/retell-client-js-sdk/commit/61583d8eab61d78b67a5b1c71a8e4fb8427cb1d6))
* release the microphone before notifying call-ended listeners ([f739af6](https://github.com/RetellAI/retell-client-js-sdk/commit/f739af6842348ac7e27ab2ed599396766022ccf5))
* remove the retired LiveKit dependency from the browser SDK ([d47c33f](https://github.com/RetellAI/retell-client-js-sdk/commit/d47c33fde658b59e0eb3162688fe185bca453574))

## [3.0.4](https://github.com/RetellAI/retell-client-js-sdk/compare/v3.0.3...v3.0.4) (2026-11-06)


### Bug Fixes

* recover gateway web calls from brief network drops ([#37](https://github.com/RetellAI/retell-client-js-sdk/issues/37)) ([e79222c](https://github.com/RetellAI/retell-client-js-sdk/commit/e79222ce0d43cb134b1f4bedf0c47e0951f0a556))
* retry the gateway WHIP POST in the published builds ([#39](https://github.com/RetellAI/retell-client-js-sdk/issues/39)) ([1e3aa58](https://github.com/RetellAI/retell-client-js-sdk/commit/1e3aa58eb4d591a0a43c96fc48007df8c0c004a3))

## [3.0.3](https://github.com/RetellAI/retell-client-js-sdk/compare/v3.0.2...v3.0.3) (2026-10-19)


### Bug Fixes

* prevent call takeover after the monitor disconnects ([#35](https://github.com/RetellAI/retell-client-js-sdk/issues/35)) ([8796a44](https://github.com/RetellAI/retell-client-js-sdk/commit/8796a44bf24e288862a77b789bba9185b152a872))

## [3.0.2](https://github.com/RetellAI/retell-client-js-sdk/compare/v3.0.1...v3.0.2) (2026-09-30)


### Bug Fixes

* Recover from failed gateway takeovers and retry transient negotiation failures once. ([#29](https://github.com/RetellAI/retell-client-js-sdk/pull/29))
* Automate SDK releases and validate package entry points in CI. ([#30](https://github.com/RetellAI/retell-client-js-sdk/pull/30))
