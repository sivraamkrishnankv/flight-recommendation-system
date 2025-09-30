declare module "react-simple-maps" {
  import React from "react";

  type AnyProps = Record<string, unknown>;

  export const ComposableMap: React.ComponentType<AnyProps>;
  export const Geographies: React.ComponentType<AnyProps>;
  export const Geography: React.ComponentType<AnyProps>;
  export const Marker: React.ComponentType<AnyProps>;
}
  