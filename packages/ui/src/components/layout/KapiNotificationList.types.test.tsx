import { expectTypeOf, it } from "vitest";
import type { KapiNotification } from "./KapiNotificationBell";
import { KapiNotificationList } from "./KapiNotificationList";

const items: KapiNotification<"a" | "b">[] = [{ id: "a", title: "Uno" }];

it("the ids come from the items, never from the selection", () => {
  const ok = (
    <KapiNotificationList
      items={items}
      selectedIds={["a"]}
      onSelectedIdsChange={(ids) => expectTypeOf(ids).toEqualTypeOf<("a" | "b")[]>()}
    />
  );
  // @ts-expect-error -- "z" is not the id of any item
  const wrong = <KapiNotificationList items={items} selectedIds={["z"]} />;
  void [ok, wrong];
});
