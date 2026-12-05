import { BookbeatSidebarAd, type BookbeatSidebarPlacement } from "@/components/bookbeat-sidebar-ad";

export function StickyLeftAdRail({ placement = "blog-left-sidebar" }: {
  placement?: Extract<BookbeatSidebarPlacement, "blog-left-sidebar" | "occupation-left-sidebar">;
} = {}) {
  return (
    <div className="sticky-left-ad-rail">
      <BookbeatSidebarAd placement={placement} />
    </div>
  );
}
