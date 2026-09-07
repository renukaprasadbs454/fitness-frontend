import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { BackButton } from "@/components/BackButton";
import { SafeAreaView } from "react-native-safe-area-context";
import { RootStackParamList } from "@/types/navigation";
import { getBlogs, getVideos, getTips, type ContentPost } from "@/services/content.service";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

type Nav = NativeStackNavigationProp<RootStackParamList, "Content">;
type Tab = "blogs" | "videos" | "tips";

const FETCHERS: Record<Tab, (params?: { page?: number; limit?: number }) => Promise<{ items: ContentPost[] }>> = {
  blogs: getBlogs,
  videos: getVideos,
  tips: getTips
};

export function ContentScreen() {
  const navigation = useNavigation<Nav>();
  const [tab, setTab] = useState<Tab>("blogs");
  const [posts, setPosts] = useState<ContentPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    FETCHERS[tab]()
      .then(({ items }) => setPosts(items))
      .catch(() => setPosts([]))
      .finally(() => setIsLoading(false));
  }, [tab]);

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <View className={`flex-1 px-5 pt-2 ${WEB_CONTAINED_2XL}`}>
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Learn</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">Blogs, videos, and quick tips from the FitNerve team.</Text>

        <View className="mb-4 flex-row rounded-full bg-slate-100 p-1">
          {(["blogs", "videos", "tips"] as Tab[]).map((t) => (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              className={`flex-1 items-center rounded-full py-2 ${tab === t ? "bg-primary" : ""}`}
            >
              <Text className={`text-sm font-semibold capitalize ${tab === t ? "text-white" : "text-slate-600"}`}>{t}</Text>
            </Pressable>
          ))}
        </View>

        <FlatList
          contentContainerClassName="pb-10"
          data={posts}
          keyExtractor={(item) => item.id}
          windowSize={7}
          maxToRenderPerBatch={8}
          initialNumToRender={8}
          removeClippedSubviews
          ListHeaderComponent={isLoading ? <ActivityIndicator color="#2563EB" /> : null}
          renderItem={({ item: post }) => (
            <Pressable
              onPress={() => navigation.navigate("ContentDetail", { slug: post.slug })}
              className="mb-4 rounded-[24px] border border-white/80 bg-white p-5 shadow-soft shadow-slate-900/5"
            >
              <Text className="text-lg font-bold text-text">{post.title}</Text>
              {post.summary ? <Text className="mt-2 text-sm leading-6 text-muted" numberOfLines={2}>{post.summary}</Text> : null}
              {post.category ? <Text className="mt-3 text-xs font-semibold uppercase tracking-[1px] text-primary">{post.category.name}</Text> : null}
            </Pressable>
          )}
          ListEmptyComponent={!isLoading ? <Text className="text-sm text-muted">Nothing published yet.</Text> : null}
        />
      </View>
    </SafeAreaView>
  );
}

