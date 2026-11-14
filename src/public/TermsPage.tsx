import { useEffect, useState } from "react";
import { Text } from "react-native";
import { getCurrentPrivacyNotice, type CurrentLegalDocuments } from "@/services/auth.service";
import { DocumentPage, Paragraph } from "./PublicLayout";

export function TermsPage() {
  const [documents, setDocuments] = useState<CurrentLegalDocuments | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { let active = true; getCurrentPrivacyNotice().then((value) => { if (active) setDocuments(value); }).catch(() => { if (active) setError("The current Terms and Conditions are not available right now."); }); return () => { active = false; }; }, []);
  const updated = documents?.effectiveAt ? new Date(documents.effectiveAt).toLocaleDateString() : "Current version";
  return <DocumentPage title={documents?.termsTitle || "Terms and Conditions"} lastUpdated={updated} intro={documents ? `Version ${documents.termsVersion}` : "FitNerve Terms and Conditions"}>
    {documents?.termsBody ? <Paragraph>{documents.termsBody}</Paragraph> : <Text className="text-base text-slate-600">{error || "Loading the current Terms and Conditions…"}</Text>}
  </DocumentPage>;
}
