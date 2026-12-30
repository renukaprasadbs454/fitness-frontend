import { TextLink } from "@/components/Links";
import { PageHead } from "@/components/PageHead";

export default function NotFound() {
  return (
    <PageHead title="That page isn't here">
      <p>The link may be old, or the address may have a typo.</p>
      <TextLink href="/">Go to the home page</TextLink>
    </PageHead>
  );
}
