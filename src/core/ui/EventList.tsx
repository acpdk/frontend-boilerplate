import { formatDateTime } from "../i18n/format.ts";
import { type MessageKey, m } from "../i18n/messages.ts";
import { Button } from "./Button.tsx";
import { Empty } from "./Empty.tsx";
import { Row } from "./Group.tsx";

interface Event {
  id: string;
  action: string;
  at: string;
  ip_prefix?: string | null;
}

interface EventListProps {
  label: string;
  log: { data: { pages: Event[][] }; hasNextPage: boolean; isFetchingNextPage: boolean; fetchNextPage: () => unknown };
  name: (action: string) => MessageKey | undefined;
  empty?: string;
}

export function EventList({ label, log, name, empty }: EventListProps) {
  const events = log.data.pages.flat();
  return (
    <>
      {events.length === 0 && empty && <Empty title={empty} />}
      {events.length > 0 && (
        <ul className="list" aria-label={label}>
          {events.map((event) => {
            const key = name(event.action);
            return (
              <Row
                key={event.id}
                title={key ? m[key] : event.action}
                sub={`${formatDateTime(event.at)}${event.ip_prefix ? ` · ${event.ip_prefix}` : ""}`}
              />
            );
          })}
        </ul>
      )}
      {log.hasNextPage && (
        <div>
          <Button pending={log.isFetchingNextPage} onClick={() => log.fetchNextPage()}>
            {m.common_load_more}
          </Button>
        </div>
      )}
    </>
  );
}
