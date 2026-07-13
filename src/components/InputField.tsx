import { Text, TextInput, TextInputProps, View } from "react-native";

type Props = TextInputProps & {
  label: string;
  placeholder: string;
  value?: string;
  errorMessage?: string;
};

export function InputField({ label, placeholder, value, errorMessage, ...props }: Props) {
  return (
    <View className="mb-4">
      <Text className="mb-2 text-sm font-semibold uppercase tracking-[1.2px] text-slate-500">{label}</Text>
      <TextInput
        value={value}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        className={`rounded-[24px] border bg-white px-5 py-4 text-base text-slate-900 shadow-soft shadow-slate-900/5 ${errorMessage ? "border-orange-400" : "border-border"}`}
        {...props}
      />
      {errorMessage ? <Text className="mt-2 px-2 text-sm text-orange-500">{errorMessage}</Text> : null}
    </View>
  );
}
