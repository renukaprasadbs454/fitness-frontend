import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { Image } from "expo-image";
import { RouteProp, useRoute } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackButton } from "@/components/BackButton";
import { RootStackParamList } from "@/types/navigation";
import { getPostBySlug, type ContentPost } from "@/services/content.service";
import { resolveMediaUrl } from "@/services/apiClient";
import { getAuthErrorMessage } from "@/services/auth.service";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

type Route = RouteProp<RootStackParamList, "ContentDetail">;

export function ContentDetailScreen() {
  const route = useRoute<Route>();
  const [post, setPost] = useState<ContentPost>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>();

  useEffect(() => {
    getPostBySlug(route.params.slug)
      .then(setPost)
      .catch((err) => setError(getAuthErrorMessage(err, "Unable to load this post.")))
      .finally(() => setIsLoading(false));
  }, [route.params.slug]);

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color="#2563EB" />
      </SafeAreaView>
    );
  }

  if (!post) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
        <BackButton />
        <View className="flex-1 items-center justify-center px-5">
          <Text className="text-base text-muted">{error ?? "Post not found."}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const coverUrl = resolveMediaUrl(post.coverImageUrl);

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-10 pt-2">
        {coverUrl ? <Image source={{ uri: coverUrl }} className="mb-4 h-48 w-full rounded-[24px]" contentFit="cover" transition={150} /> : null}
        <Text className="text-3xl font-bold tracking-tight text-text">{post.title}</Text>
        <Text className="mt-1 text-xs uppercase tracking-[1px] text-muted">{post.author.fullName} · {post.publishedAt ? new Date(post.publishedAt).toLocaleDateString() : ""}</Text>
        {post.summary ? <Text className="mt-4 text-base leading-6 text-slate-700">{post.summary}</Text> : null}
        {post.videoUrl ? (
          <View className="mt-4 rounded-[20px] bg-slate-900 p-4">
            <Text className="text-sm text-white">Video: {post.videoUrl}</Text>
          </View>
        ) : null}
        {post.body ? <Text className="mt-4 text-sm leading-6 text-slate-600">{post.body}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

