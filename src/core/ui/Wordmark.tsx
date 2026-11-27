import { product } from "#src/app/product.ts";
import { m } from "../i18n/messages.ts";

export function Wordmark() {
  return (
    <span className="wm">
      <span className="seal" aria-hidden="true">
        {product.seal}
      </span>
      <span>
        DK <b>{m[product.name]}</b>
      </span>
    </span>
  );
}
