import React from "react";
import { Pressable, Text, View } from "react-native";

type State = { failed: boolean };

/** Prevents an unexpected render exception from leaving the app on a blank view. */
export class AppErrorBoundary extends React.Component<React.PropsWithChildren, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <View className="flex-1 items-center justify-center bg-background px-8">
        <Text className="mb-2 text-center text-2xl font-bold text-text">Something went wrong</Text>
        <Text className="mb-6 text-center text-sm leading-6 text-muted">
          FitNerve hit an unexpected problem. Your saved account data has not been changed. Please try loading the app again.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => this.setState({ failed: false })}
          className="rounded-2xl bg-blue-600 px-6 py-4"
        >
          <Text className="font-semibold text-white">Try again</Text>
        </Pressable>
      </View>
    );
  }
}
