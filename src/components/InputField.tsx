import { ReactNode } from "react";
import { Text, TextInput, TextInputProps, View } from "react-native";

type Props = TextInputProps & {
  label: string;
  placeholder: string;
  value?: string;
  errorMessage?: string;
  rightAdornment?: ReactNode;
};

export function InputField({ label, placeholder, value, errorMessage, rightAdornment, ...props }: Props) {
  return (
    <View className="mb-4">
      <Text className="mb-2 text-sm font-semibold uppercase tracking-[1.2px] text-slate-500">{label}</Text>
      <View className="relative">
        <TextInput
          value={value}
          placeholder={placeholder}
          placeholderTextColor="#94A3B8"
          className={`rounded-[24px] border bg-white px-5 py-4 text-base text-slate-900 shadow-soft shadow-slate-900/5 ${rightAdornment ? "pr-16" : ""} ${errorMessage ? "border-orange-400" : "border-border"}`}
          {...props}
        />
        {rightAdornment ? <View className="absolute bottom-0 right-5 top-0 justify-center">{rightAdornment}</View> : null}
      </View>
      {errorMessage ? <Text className="mt-2 px-2 text-sm text-orange-500">{errorMessage}</Text> : null}
    </View>
  );
}

