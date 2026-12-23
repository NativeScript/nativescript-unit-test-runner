## [5.0.1](https://github.com/NativeScript/nativescript-unit-test-runner/compare/v5.0.0...v5.0.1) (2026-12-23)


### Bug Fixes

* accept messages over 1 MiB in the Foundation transport ([#105](https://github.com/NativeScript/nativescript-unit-test-runner/issues/105)) ([c85f110](https://github.com/NativeScript/nativescript-unit-test-runner/commit/c85f1102151ddd658fa7bc811a716158ba8ad21b))
* allow for a cold native build in the default connect timeout ([#104](https://github.com/NativeScript/nativescript-unit-test-runner/issues/104)) ([d982005](https://github.com/NativeScript/nativescript-unit-test-runner/commit/d9820059ba2dfd99fefc2e49a17d696d25e8b960))


### Features

* support tvOS ([#99](https://github.com/NativeScript/nativescript-unit-test-runner/issues/99)) ([b73b064](https://github.com/NativeScript/nativescript-unit-test-runner/commit/b73b064bf8f54eaec1203a588edc8c97b892f81b))

# [5.0.0](https://github.com/NativeScript/nativescript-unit-test-runner/compare/v4.0.1...v5.0.0) (2026-08-27)


### Features

* vitest support ([#80](https://github.com/NativeScript/nativescript-unit-test-runner/issues/80)) ([5728ccc](https://github.com/NativeScript/nativescript-unit-test-runner/commit/5728ccc3088745212050c657800ce98880b36cbe))

## [4.0.1](https://github.com/NativeScript/nativescript-unit-test-runner/compare/v4.0.0...v4.0.1) (2025-12-03)


### Bug Fixes

* use proper ES Module syntax ([#68](https://github.com/NativeScript/nativescript-unit-test-runner/issues/68)) ([64d405a](https://github.com/NativeScript/nativescript-unit-test-runner/commit/64d405a1a0b463b39b3726e64d0bbe1194f87fa0))



# [4.0.0](https://github.com/NativeScript/nativescript-unit-test-runner/compare/v3.0.4...v4.0.0) (2025-11-20)


### Features

* NativeScript v9 support ([b344f63](https://github.com/NativeScript/nativescript-unit-test-runner/commit/b344f639e6b5b7afc7666a9f8a4ebf1321520ae8))



## [3.0.4](https://github.com/NativeScript/nativescript-unit-test-runner/compare/v3.0.3...v3.0.4) (2022-05-23)


### Bug Fixes

* **log:** fetching error ([#59](https://github.com/NativeScript/nativescript-unit-test-runner/issues/59)) ([c10f1e4](https://github.com/NativeScript/nativescript-unit-test-runner/commit/c10f1e466b92a8f0d61e2db4ffcc6a332878bea3))



## [3.0.3](https://github.com/NativeScript/nativescript-unit-test-runner/compare/v3.0.2...v3.0.3) (2022-03-21)


### Bug Fixes

* **android:** properly force quit the application ([#57](https://github.com/NativeScript/nativescript-unit-test-runner/issues/57)) ([a95b505](https://github.com/NativeScript/nativescript-unit-test-runner/commit/a95b505529984710f726e5b91239e4d89d092443))



## [3.0.2](https://github.com/NativeScript/nativescript-unit-test-runner/compare/v3.0.1...v3.0.2) (2021-12-11)


### Features

* disable aot build for angular (use jit instead) ([#56](https://github.com/NativeScript/nativescript-unit-test-runner/issues/56)) ([6d6cecc](https://github.com/NativeScript/nativescript-unit-test-runner/commit/6d6ceccc88af1881cdf645aca190e5131077da21))



## [3.0.1](https://github.com/NativeScript/nativescript-unit-test-runner/compare/v3.0.0...v3.0.1) (2021-11-28)


### Bug Fixes

* ignore unit test files in core projects ([#54](https://github.com/NativeScript/nativescript-unit-test-runner/issues/54)) ([8905654](https://github.com/NativeScript/nativescript-unit-test-runner/commit/8905654659517d230a83ab18609901c1c1d1287d))
* IgnorePlugin reference ([694bf7b](https://github.com/NativeScript/nativescript-unit-test-runner/commit/694bf7bdaa7519250f43608570da8f0892c409c4))


### Features

* allow webpack test setup to be async ([#55](https://github.com/NativeScript/nativescript-unit-test-runner/issues/55)) ([0e9fbe4](https://github.com/NativeScript/nativescript-unit-test-runner/commit/0e9fbe43141e040c9f0e72263bdefdef0eca8153))



# [3.0.0](https://github.com/NativeScript/nativescript-unit-test-runner/compare/v2.0.0...v3.0.0) (2021-11-23)


### Bug Fixes

* default ip for android emulators ([#52](https://github.com/NativeScript/nativescript-unit-test-runner/issues/52)) ([97eea37](https://github.com/NativeScript/nativescript-unit-test-runner/commit/97eea37eb7d2a920af0d85509676674d48b6d079))
* angular updates ([0eb7184](https://github.com/NativeScript/nativescript-unit-test-runner/commit/0eb71849f96cdafaa84077eb665f3c60daaf77eb))
* ensure compatibility running test-loader last ([#49](https://github.com/NativeScript/nativescript-unit-test-runner/issues/49)) ([6842f96](https://github.com/NativeScript/nativescript-unit-test-runner/commit/6842f96be830d8eec667b06d8e8fc6403e7f1b18))
* getTestEntrypoint ([9e4b885](https://github.com/NativeScript/nativescript-unit-test-runner/commit/9e4b88567ce561839acdcb0802fee45869cdde8d))
* replace all separators with / ([#50](https://github.com/NativeScript/nativescript-unit-test-runner/issues/50)) ([4ba5ee9](https://github.com/NativeScript/nativescript-unit-test-runner/commit/4ba5ee9ff3a2a1939655301b301903c29c51844e))
* update socket events for karma 6 ([e7b19d8](https://github.com/NativeScript/nativescript-unit-test-runner/commit/e7b19d819ed3ff77ad7ec79b1d424460731e40d7))


### Features

* add --env.codeCoverage ([877cc3c](https://github.com/NativeScript/nativescript-unit-test-runner/commit/877cc3c12c6a138ee3e4f9d0bb2d2cb26310dfaa))
* add unitTesting gradle variable ([#46](https://github.com/NativeScript/nativescript-unit-test-runner/issues/46)) ([e80dd39](https://github.com/NativeScript/nativescript-unit-test-runner/commit/e80dd39cfd0c9869413838f58b68f1630bead63b))
* better API ([145f8eb](https://github.com/NativeScript/nativescript-unit-test-runner/commit/145f8ebc5393bb766059b7a995a47861d21c83d0))
* keep compatibility with test-runner v2 ([8212103](https://github.com/NativeScript/nativescript-unit-test-runner/commit/8212103bd5595bddc4e5f08119cec6f24d2e02da))
* support keeping app open after run via --env.stayOpen ([#48](https://github.com/NativeScript/nativescript-unit-test-runner/issues/48)) ([e3ee135](https://github.com/NativeScript/nativescript-unit-test-runner/commit/e3ee135782577aa3d8920df112cf100b74c58655))
