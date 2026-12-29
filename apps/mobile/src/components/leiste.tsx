import type { ComponentProps } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CalendarDays, CarFront, CircleUserRound, House, Wallet } from "lucide-react-native";
import { RADIUS } from "@oldtimer/shared";
import { RAND } from "@/lib/masse";
import { useFarben } from "@/lib/thema";

const SYMBOLE = { index: House, garage: CarFront, termine: CalendarDays, kosten: Wallet, konto: CircleUserRound };
type Props = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

/** Schwebende schwarze Pille, aktives Symbol im grünen Kreis (farbschema.jpg). */
export function Leiste({ state, descriptors, navigateToTab }: Props) {
  const f = useFarben(), rand = useSafeAreaInsets();
  return (
    <View style={[s.platz, { bottom: Math.max(rand.bottom, 16) }]}>
      <View accessibilityRole="tablist" style={[s.pille, { backgroundColor: f.leiste }]}>
        {state.routes.map((r, i) => {
          const an = i === state.index;
          const S = SYMBOLE[r.name as keyof typeof SYMBOLE];
          return (
            <Pressable key={r.key} accessibilityRole="tab" accessibilityLabel={descriptors[r.key]?.options.title} accessibilityState={{ selected: an }} onPress={() => navigateToTab(r.key)} style={({ pressed }) => [s.ziel, { backgroundColor: an ? f.akzent : "transparent", opacity: pressed ? 0.7 : 1 }]}>
              <S size={24} color={an ? f.aufAkzent : f.aufLeiste} opacity={an ? 1 : 0.75} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  platz: { position: "absolute", left: RAND, right: RAND, alignItems: "center", pointerEvents: "box-none" },
  pille: { width: "100%", maxWidth: 400, flexDirection: "row", justifyContent: "space-between", padding: 6, borderRadius: RADIUS.pille, boxShadow: "0 8px 24px rgba(14,14,12,0.18)" },
  ziel: { width: 56, flexShrink: 1, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
});
