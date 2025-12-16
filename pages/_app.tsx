import "@mantine/core/styles.css"
import "@mantine/charts/styles.css"
import "@mantine/notifications/styles.css"
import "@/styles/globals.css"
import type { AppProps } from "next/app"
import Head from "next/head"
import { createTheme, MantineProvider } from "@mantine/core"
import {
  Provider as UrqlProvider,
  cacheExchange,
  Client,
  fetchExchange,
} from "urql"
import { Notifications } from "@mantine/notifications"
import { EngineerProvider } from "@/context/Engineer"
import { DashboardRefreshProvider } from "@/context/DashboardRefreshContext"

const theme = createTheme({
  fontFamily: "IBM_Plex_Sans",
  primaryColor: "rerec",
  colors: {
    rerec: [
      "#eff2fb",
      "#dce0ef",
      "#b4bee2",
      "#8a9ad5",
      "#677cca",
      "#5268c4",
      "#172554",
      "#384fab",
      "#30469a",
      "#253c88",
    ],
  },
})

export const urqlClient = new Client({
  url: process.env.NEXT_PUBLIC_GRAPHQL_ENDPOINT ?? "http://localhost:4000",
  fetchOptions: {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
  },
  exchanges: [cacheExchange, fetchExchange],
})

export default function App({ Component, pageProps }: AppProps) {
  return (
    <UrqlProvider value={urqlClient}>
      <EngineerProvider>
        <MantineProvider theme={theme}>
          <Notifications />
          <Head>
            <meta
              name="viewport"
              content="minimum-scale=1, initial-scale=1, width=device-width, shrink-to-fit=no, user-scalable=no, viewport-fit=cover"
            />
          </Head>
          <DashboardRefreshProvider>
            <Component {...pageProps} />
          </DashboardRefreshProvider>
        </MantineProvider>
      </EngineerProvider>
    </UrqlProvider>
  )
}
