import type { ComponentType, ReactNode } from "react";
import { Image, ScrollView, Text, View, useWindowDimensions, type TextProps } from "react-native";
import { OFFICIAL_EMAIL, SUPPORT_EMAIL } from "@/constants/contact";

// Shared chrome for the public (unauthenticated) web pages: "/", "/privacy-policy",
// "/terms" and "/delete-account". These pages only ever render on web (see App.tsx), outside the
// NavigationContainer, so navigation between them is plain anchor links.

export { OFFICIAL_EMAIL, SUPPORT_EMAIL };
export const APP_PATH = "/app";
export const PUBLIC_LINKS = {
  home: "/",
  privacy: "/privacy-policy",
  terms: "/terms",
  deleteAccount: "/delete-account"
} as const;

// Breakpoint mirrors the `tablet` screen in tailwind.config.js.
const WIDE_BREAKPOINT = 700;

export function useIsWide() {
  return useWindowDimensions().width >= WIDE_BREAKPOINT;
}

// react-native-web renders <Text href> as a real <a>, which is what a crawler
// (and Google's reviewer) needs to find the Privacy Policy / Terms links. RN's
// TextProps don't declare the web-only prop, hence the cast.
type AnchorTextProps = TextProps & { href?: string; hrefAttrs?: { target?: string; rel?: string } };
const AnchorText = Text as ComponentType<AnchorTextProps>;

type LinkProps = {
  href: string;
  children: ReactNode;
  className?: string;
  external?: boolean;
};

export function WebLink({ href, children, className = "text-primary font-semibold", external = false }: LinkProps) {
  return (
    <AnchorText href={href} hrefAttrs={external ? { target: "_blank", rel: "noopener noreferrer" } : undefined} className={className}>
      {children}
    </AnchorText>
  );
}

export function Heading({ level, children, className = "" }: { level: 1 | 2 | 3; children: ReactNode; className?: string }) {
  return (
    <Text role="heading" aria-level={level} className={className}>
      {children}
    </Text>
  );
}

export function Paragraph({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <Text className={`mb-3 text-base leading-7 text-slate-700 ${className}`}>{children}</Text>;
}

export function BulletList({ items }: { items: ReactNode[] }) {
  return (
    <View className="mb-3 pl-1">
      {items.map((item, index) => (
        <View key={index} className="mb-1.5 flex-row">
          <Text className="mr-2 text-base leading-7 text-primary">•</Text>
          <Text className="flex-1 text-base leading-7 text-slate-700">{item}</Text>
        </View>
      ))}
    </View>
  );
}

function Header() {
  const isWide = useIsWide();

  return (
    <View className="border-b border-border bg-white">
      <View className="w-full max-w-5xl flex-row items-center justify-between self-center px-5 py-3">
        <WebLink href={PUBLIC_LINKS.home} className="text-text">
          <View className="flex-row items-center">
            <Image source={require("../../assets/images/Fitnerve.png")} alt="FitNerve logo" resizeMode="contain" style={{ width: 36, height: 36 }} />
            <Text className="ml-2 text-xl font-bold tracking-tight text-text">FitNerve</Text>
          </View>
        </WebLink>
        <View className="flex-row items-center">
          {isWide ? (
            <>
              <WebLink href={PUBLIC_LINKS.privacy} className="mr-5 text-sm font-semibold text-slate-600">
                Privacy Policy
              </WebLink>
              <WebLink href={PUBLIC_LINKS.terms} className="mr-5 text-sm font-semibold text-slate-600">
                Terms of Service
              </WebLink>
            </>
          ) : null}
          <WebLink href={APP_PATH} className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white">
            Open FitNerve
          </WebLink>
        </View>
      </View>
    </View>
  );
}

function Footer() {
  return (
    <View className="border-t border-border bg-white">
      <View className="w-full max-w-5xl self-center px-5 py-8">
        <View className="flex-row flex-wrap items-center">
          <Image source={require("../../assets/images/Fitnerve.png")} alt="" resizeMode="contain" style={{ width: 28, height: 28 }} />
          <Text className="ml-2 text-base font-bold text-text">FitNerve</Text>
        </View>
        <Text className="mt-2 text-sm leading-6 text-muted">A fitness and wellness application for tracking workouts, activity and progress, and staying connected with coaches.</Text>
        <View className="mt-4 flex-row flex-wrap items-center">
          <WebLink href={PUBLIC_LINKS.privacy} className="mr-2 text-sm font-semibold text-primary">
            Privacy Policy
          </WebLink>
          <Text className="mr-2 text-sm text-muted">|</Text>
          <WebLink href={PUBLIC_LINKS.terms} className="mr-2 text-sm font-semibold text-primary">
            Terms of Service
          </WebLink>
          <Text className="mr-2 text-sm text-muted">|</Text>
          <WebLink href={PUBLIC_LINKS.deleteAccount} className="mr-2 text-sm font-semibold text-primary">
            Delete account
          </WebLink>
          <Text className="mr-2 text-sm text-muted">|</Text>
          <WebLink href={`mailto:${SUPPORT_EMAIL}`} className="mr-4 text-sm font-semibold text-primary">
            Support: {SUPPORT_EMAIL}
          </WebLink>
          <WebLink href={`mailto:${OFFICIAL_EMAIL}`} className="text-sm font-semibold text-primary">
            General: {OFFICIAL_EMAIL}
          </WebLink>
        </View>
        <Text className="mt-4 text-xs text-muted">© {new Date().getFullYear()} FitNerve. All rights reserved.</Text>
      </View>
    </View>
  );
}

export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="min-h-full">
      <Header />
      <View className="flex-1">{children}</View>
      <Footer />
    </ScrollView>
  );
}

/** Standard reading layout for long-form legal pages. */
export function DocumentPage({ title, lastUpdated, intro, children }: { title: string; lastUpdated: string; intro: string; children: ReactNode }) {
  return (
    <PublicLayout>
      <View className="w-full max-w-3xl self-center px-5 pb-16 pt-10">
        <Heading level={1} className="text-4xl font-bold tracking-tight text-text">
          {title}
        </Heading>
        <Text className="mt-2 text-sm text-muted">Last updated: {lastUpdated}</Text>
        <Paragraph className="mt-5">{intro}</Paragraph>
        {children}
      </View>
    </PublicLayout>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="mt-8">
      <Heading level={2} className="mb-3 text-2xl font-bold tracking-tight text-text">
        {title}
      </Heading>
      {children}
    </View>
  );
}

export function SubSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="mt-4">
      <Heading level={3} className="mb-2 text-lg font-bold text-text">
        {title}
      </Heading>
      {children}
    </View>
  );
}
