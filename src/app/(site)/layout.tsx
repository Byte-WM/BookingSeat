import { SiteFooter } from "@/components/site-footer";

// Every page but the home page: the content in main, then the plain footer. The home page ends in the kit's
// footer.closing instead (its closing call and the same links), so it lives outside this group.
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <main id="top">{children}</main>
      <SiteFooter />
    </>
  );
}
