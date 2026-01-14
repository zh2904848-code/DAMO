import React from 'react';
import type { AppProps } from 'next/app';
import Head from 'next/head';

export default function MyApp({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>AmzVisio - 亚马逊设计架构师</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Abril+Fatface&family=Anton&family=Bebas+Neue&family=Caveat:wght@700&family=Cinzel:wght@600;800&family=DM+Sans:wght@400;500;700&family=DM+Serif+Display&family=Dancing+Script:wght@700&family=Exo+2:wght@400;700&family=Fjalla+One&family=Fredoka:wght@400;600&family=Great+Vibes&family=Lato:wght@300;400;700&family=Merriweather:wght@300;700&family=Montserrat:wght@400;500;800;900&family=Nunito:wght@400;700&family=Open+Sans:wght@400;600&family=Orbitron:wght@500;700&family=Patrick+Hand&family=Playfair+Display:wght@700&family=Poppins:wght@400;600;800&family=Prata&family=Quicksand:wght@400;600&family=Roboto+Slab:wght@400;700&family=Roboto:wght@400;700&family=Share+Tech+Mono&family=Source+Code+Pro:wght@400;600&family=Oswald:wght@500;700&display=swap" rel="stylesheet" />
        <style>{`
          body { font-family: 'Inter', sans-serif; background-color: #020617; background-image: radial-gradient(circle at 15% 50%, rgba(79, 70, 229, 0.08), transparent 25%), radial-gradient(circle at 85% 30%, rgba(236, 72, 153, 0.08), transparent 25%); background-attachment: fixed; color: #e2e8f0; }
          ::-webkit-scrollbar { width: 6px; height: 6px; }
          ::-webkit-scrollbar-track { background: transparent; }
          ::-webkit-scrollbar-thumb { background: #334155; border-radius: 3px; }
          ::-webkit-scrollbar-thumb:hover { background: #475569; }
          .ease-spring { transition-timing-function: cubic-bezier(0.34, 1.56, 0.64, 1); }
          .glass-panel { background: rgba(15, 23, 42, 0.6); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.08); }
        `}</style>
      </Head>
      <Component {...pageProps} />
    </>
  );
}
