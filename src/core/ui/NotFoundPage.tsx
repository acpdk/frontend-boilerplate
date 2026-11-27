import { Link } from "@tanstack/react-router";
import { m } from "../i18n/messages.ts";
import { Gate } from "./Gate.tsx";

export function NotFoundPage() {
  return (
    <Gate title={m.common_not_found_title}>
      <Link to="/" className="btn btn-primary btn-lg btn-block">
        {m.common_back_home}
      </Link>
    </Gate>
  );
}
