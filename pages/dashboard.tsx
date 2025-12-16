import { useEngineer } from "@/context/Engineer"
import {
  projectsByEngineerQuery,
  projectsByStatusQuery,
} from "@/graphql/queries"
import { DonutChart } from "@mantine/charts"
import { Avatar, Badge, Button, Card, Input, Loader, Tabs } from "@mantine/core"
import { useViewportSize } from "@mantine/hooks"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/router"
import React, { useEffect, useState } from "react"
import { useQuery } from "urql"
import { useDashboardRefresh } from "@/context/DashboardRefreshContext"
import { Project, ProjectsByStatusItem } from "@/types"

const colorMap = {
  created: "indigo",
  "in progress": "orange",
  completed: "blue",
  commissioned: "green",
  paused: "gray",
}

function Dashboard() {
  const { engineer } = useEngineer()
  const [projectsByStatus, setProjectsByStatus] = useState<
    ProjectsByStatusItem[]
  >([])
  const [projects, setProjects] = useState<Project[]>([])
  const [search, setSearch] = useState("")
  const { setRefreshFn } = useDashboardRefresh()

  const router = useRouter()
  const { width } = useViewportSize()

  useEffect(() => {
    if (!engineer) router.push("/login")
  }, [engineer])

  const [{ data, fetching, error }, reexecuteQuery] = useQuery({
    query: projectsByStatusQuery,
    variables: { engineerId: engineer?.id ?? null },
  })

  useEffect(() => {
    setRefreshFn(() => reexecuteQuery({ requestPolicy: "network-only" }))
  }, [setRefreshFn, reexecuteQuery])

  const [{ data: pData, fetching: pFetching, error: pError }] = useQuery({
    query: projectsByEngineerQuery,
    variables: { engineerId: engineer?.id ?? null },
  })

  useEffect(() => {
    if (!data) return
    setProjectsByStatus(data.projectsByStatusEngineer)
  }, [data])

  useEffect(() => {
    if (!pData) return
    setProjects(pData.projectsByEngineer)
  }, [pData])

  if (fetching || pFetching)
    return (
      <div className="w-full justify-center h-screen flex items-center">
        <Loader size="lg" className="m-20" />
      </div>
    )
  if (error || pError)
    return (
      <div className="w-full justify-center h-screen flex items-center">
        <span className="text-red-500">An error occured! </span>
      </div>
    )

  const filteredProjects = projects.filter((p) => {
    const query = search.toLowerCase()

    return (
      p.name.toLowerCase().includes(query) ||
      p.contractor.full_name.toLowerCase().includes(query) ||
      p.status.toLowerCase().includes(query)
    )
  })

  return (
    <div>
      {/* Header */}
      <div className="flex p-4 justify-between items-center w-full">
        <Image alt="logo" src="/logo.png" width={100} height={72} />

        {engineer && (
          <Link href="/login">
            <Avatar color="blue">
              {engineer.full_name
                .split(" ")
                .map((n) => n.charAt(0))
                .join("")}
            </Avatar>
          </Link>
        )}
      </div>

      {/* Chart */}

      <div className="flex justify-center w-full">
        <DonutChart
          size={width - 200}
          data={projectsByStatus.map((status, idx) => ({
            name: status?.name?.toUpperCase(),
            value: status?.value,
            color: colorMap[status?.name] + ".6",
          }))}
          chartLabel="My Projects"
        />
      </div>

      {/* Projects */}

      <div className="p-8 space-y-4">
        <h1 className="font-bold">Projects</h1>
        <Input
          size="xs"
          placeholder="Search by name, contractor, or status"
          variant="filled"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {/* Total Results */}
        <div className="text-sm text-gray-600 mt-4">
          {filteredProjects.length} result
          {filteredProjects.length !== 1 ? "s" : ""}
        </div>

        {filteredProjects.map((project) => (
          <Card
            shadow="sm"
            padding={12}
            key={project.id}
            withBorder
            onClick={() => router.push(`/project/${project.id}`)}
          >
            <div className="flex justify-between items-center border-b-gray-100">
              <div>
                <div className="flex items-center space-x-2">
                  <strong>{project.name}</strong>

                  <Badge
                    color={
                      colorMap[`${project.status as keyof typeof colorMap}`] ||
                      "gray"
                    }
                    variant="light"
                    size="xs"
                    radius={"xs"}
                  >
                    {project.status}
                  </Badge>
                </div>

                <span>Contractor: {project.contractor.full_name}</span>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}

export default Dashboard
