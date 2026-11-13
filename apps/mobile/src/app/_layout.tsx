import { useEffect } from 'react';
import { Platform } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FontDisplay, useFonts } from 'expo-font';
import { AppProvider } from '../state/app-state';
import { useTheme } from '../theme';

function AppStack() {
  const { colors, dark, reducedMotion } = useTheme();

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const root = document.documentElement;
    root.style.colorScheme = dark ? 'dark' : 'light';
    root.style.setProperty('--anu-background', colors.background);
    root.style.setProperty('--anu-focus', colors.focus);
    root.style.setProperty('--anu-selection', colors.userBubble);
    root.style.setProperty('--anu-selection-ink', colors.ink);
    root.style.setProperty('--anu-scrollbar', colors.muted);
  }, [colors, dark]);

  return <>
    <StatusBar style={dark ? 'light' : 'dark'} />
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: reducedMotion ? 'none' : 'slide_from_left' }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="agent/[id]" options={{ presentation: 'modal', animation: reducedMotion ? 'none' : 'slide_from_bottom' }} />
      <Stack.Screen name="task/[id]" />
    </Stack>
  </>;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts([{
    fontFamily: 'Anu Arabic',
    fontDefinitions: [
      { path: require('../../assets/fonts/IBMPlexSansArabic-Regular.ttf'), weight: 400, display: FontDisplay.SWAP },
      { path: require('../../assets/fonts/IBMPlexSansArabic-Medium.ttf'), weight: 500, display: FontDisplay.SWAP },
      { path: require('../../assets/fonts/IBMPlexSansArabic-SemiBold.ttf'), weight: 600, display: FontDisplay.SWAP },
    ],
  }]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      document.documentElement.lang = 'ar';
      document.documentElement.dir = 'rtl';
      document.body.style.margin = '0';
      document.title = 'ANU — وكيلك لإنجاز المهام';
      const style = document.createElement('style');
      style.textContent = `
        html,body,#root{height:100%;}
        html{background:var(--anu-background,#FFFFFF);}
        body{font-family:'Anu Arabic',sans-serif;font-kerning:normal;text-rendering:optimizeLegibility;}
        *{box-sizing:border-box;scrollbar-width:thin;scrollbar-color:var(--anu-scrollbar,#73756F) transparent;}
        ::selection{background:var(--anu-selection,#EDF2E9);color:var(--anu-selection-ink,#20211F);}
        textarea,input,button{font-family:'Anu Arabic',sans-serif;}
        textarea,input{font-size:16px;caret-color:var(--anu-focus,#20211F);transition:border-color 140ms ease-out,background-color 140ms ease-out;}
        textarea::placeholder,input::placeholder{opacity:1;}
        textarea:focus-visible,input:focus-visible{border-color:var(--anu-focus,#20211F)!important;outline:2px solid var(--anu-focus,#20211F)!important;outline-offset:2px;}
        button,[role=button],[role=tab],[role=radio],[role=checkbox]{-webkit-tap-highlight-color:transparent;}
        @media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;transition-duration:0.01ms!important;animation-duration:0.01ms!important;animation-iteration-count:1!important;}}
      `;
      document.head.appendChild(style);
      return () => { style.remove(); };
    }
  }, []);

  if (!fontsLoaded && !fontError) return null;
  return <SafeAreaProvider><AppProvider><AppStack /></AppProvider></SafeAreaProvider>;
}
