# Changelog

## [3.0.5](https://github.com/RetellAI/retell-client-js-sdk/compare/v3.0.4...v3.0.5) (2026-12-08)

### Bug Fixes

* Remove the retired LiveKit dependency and reduce the browser bundle size. SDK 3.x continues to support browser-created and server-created v3 calls ([#40](https://github.com/RetellAI/retell-client-js-sdk/pull/40)).

## [4.0.0](https://github.com/RetellAI/retell-client-js-sdk/releases/tag/v4.0.0) (2026-12-09)

This release used an unintended major version. The same SDK changes are available in 3.0.5.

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
