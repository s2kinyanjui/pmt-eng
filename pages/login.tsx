"use client"

import { useEngineer } from "@/context/Engineer"
import { engineersQuery } from "@/graphql/queries"
import { Engineer, EngineersQueryResponse } from "@/types"

import { Button, Loader, Select } from "@mantine/core"
import { notifications } from "@mantine/notifications"
import Image from "next/image"
import { useRouter } from "next/navigation" // use next/navigation in App Router
import { useQuery } from "urql"

function Login() {
  const [{ data, fetching, error }] = useQuery<EngineersQueryResponse>({
    query: engineersQuery,
  })

  const router = useRouter()

  const { setEngineer, engineer } = useEngineer()

  const handleOnChangeEngineer = (value: string | null) => {
    if (!value || !data) {
      setEngineer(null)
      return
    }

    const selected = data.engineers.find(
      (e: Engineer) => e.id === Number(value)
    )

    setEngineer(selected ?? null)
  }

  const handleGoToDashboard = () => {
    if (engineer) {
      router.push("/dashboard")
    } else {
      notifications.show({ message: "Select your account" })
    }
  }

  if (fetching)
    return (
      <div className="w-full justify-center h-screen flex items-center">
        <Loader size="lg" className="m-20" />
      </div>
    )
  if (error)
    return (
      <div className="w-full justify-center h-screen flex items-center">
        <span className="text-red-500">An error occured! </span>
      </div>
    )

  return (
    <div>
      <div className="mx-auto w-4/5 justify-self-center flex-col items-center mt-24">
        <Image alt="logo" src="/logo.png" width={200} height={72} />

        <br />
        <h1 className="font-bold">Welcome back,</h1>
        <p>Sign in as an engineer to get started</p>
        <br />

        <Select
          placeholder="Select your account"
          data={data?.engineers.map((e) => ({
            label: e.full_name,
            value: e.id.toString(),
          }))}
          variant="filled"
          size="xs"
          onChange={handleOnChangeEngineer}
        />

        <br />

        <Button fullWidth size="xs" onClick={handleGoToDashboard}>
          Sign In
        </Button>
      </div>
    </div>
  )
}

export default Login
