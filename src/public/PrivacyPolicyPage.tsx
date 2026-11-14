import { useEffect, useState } from "react";
import { Text } from "react-native";
import { getCurrentPrivacyNotice, type CurrentLegalDocuments } from "@/services/auth.service";
import { DocumentPage, Paragraph } from "./PublicLayout";

export function PrivacyPolicyPage() {
  const [documents, setDocuments] = useState<CurrentLegalDocuments | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { let active = true; getCurrentPrivacyNotice().then((value) => { if (active) setDocuments(value); }).catch(() => { if (active) setError("The current Privacy Policy is not available right now."); }); return () => { active = false; }; }, []);
  const updated = documents?.effectiveAt ? new Date(documents.effectiveAt).toLocaleDateString() : "Current version";
  return <DocumentPage title={documents?.title || "Privacy Policy"} lastUpdated={updated} intro={documents ? `Version ${documents.version}` : "FitNerve Privacy Policy"}>
    {documents ? <Paragraph>{documents.body}</Paragraph> : <Text className="text-base text-slate-600">{error || "Loading the current Privacy Policy…"}</Text>}
  </DocumentPage>;
}
