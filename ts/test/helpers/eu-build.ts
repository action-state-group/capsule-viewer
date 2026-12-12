// SPDX-License-Identifier: BSD-3-Clause
// TEST ONLY (#97): `buildPresentation` for an alias-era EU fixture (see eu-pack.ts).
// Apart from eu-pack.ts so a jsdom test that only renders does not load the emitter.
import { packifyEuWith, type PackedWording } from "./eu-pack.js";

import {
  buildPresentation as build,
  type BuildPresentationOptions,
} from "../../src/presentation-builder.js";

export const buildPresentation: typeof build = ((
  bundle: unknown,
  options: BuildPresentationOptions,
) => {
  const packed = packifyEuWith(bundle, options.wording as PackedWording);
  return build(
    packed.bundle as never,
    packed.wording === undefined
      ? options
      : { ...options, wording: packed.wording },
  );
}) as typeof build;
