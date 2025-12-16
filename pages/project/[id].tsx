import { useEngineer } from "@/context/Engineer"
import {
  getLineMaterialsQuery,
  getPoleMaterialsQuery,
  getTransformerMaterialsQuery,
  milestonesQuery,
  projectNewestFeatureQuery,
  projectQuery,
} from "@/graphql/queries"
import {
  ActionIcon,
  Avatar,
  Badge,
  Button,
  Divider,
  Group,
  Loader,
  Menu,
  Modal,
  NumberInput,
  ScrollArea,
  Tabs,
  Textarea,
  Timeline,
  Tooltip,
} from "@mantine/core"
import Image from "next/image"
import { useRouter } from "next/router"
import React, { useEffect, useRef, useState } from "react"
import { useQuery } from "urql"
import { CldUploadWidget, CloudinaryUploadWidgetInfo } from "next-cloudinary"
import { urqlClient } from "../_app"
import {
  createMilestoneMutation,
  updateProjectDates,
} from "@/graphql/mutations"
import { notifications } from "@mantine/notifications"
import moment from "moment"
import {
  AddMilestoneModalProps,
  EditLineModalProps,
  EditPoleModalProps,
  EditTxModalProps,
  MaterialState,
  Milestone,
  ProjectStatus,
} from "@/types"
import Link from "next/link"
import { useDashboardRefresh } from "@/context/DashboardRefreshContext"

import { IconLayersDifference } from "@tabler/icons-react"
import AddMilestoneModal from "@/components/AddMilestoneModal"
import EditTxModal from "@/components/EditTxModal"
import EditPoleModal from "@/components/EditPoleModal"
import EditLineModal from "@/components/EditLineModal"

const safeParseImages = (images: any) => {
  if (!images) return []
  try {
    if (Array.isArray(images)) return images
    return JSON.parse(images)
  } catch (err) {
    console.warn("Invalid images JSON:", images)
    return []
  }
}

const colorMap: Record<ProjectStatus, string> = {
  created: "indigo",
  "in progress": "orange",
  completed: "blue",
  commissioned: "green",
  paused: "gray",
}

async function loadMap(
  container: HTMLDivElement,
  handlers: {
    setEditTxModalOpen: (value: boolean) => void
    setTxId: (id: number) => void
    setEditPoleModalOpen: (value: boolean) => void
    setPoleId: (id: number) => void
    setEditLineModalOpen: (value: boolean) => void
    setLineId: (id: number) => void
  },
  center?: [number, number]
) {
  const { initialize } = await import("../../utils/designer")

  const { app, cleanup, switchBasemap, refreshView } = await initialize(
    container,
    {
      onPoleClick: (info) => {
        console.log("Pole clicked:", info)
        handlers.setPoleId(info.attributes.OBJECTID)
        handlers.setEditPoleModalOpen(true)
      },

      onTransformerClick: (info) => {
        console.log("Transformer clicked:", info)
        handlers.setTxId(info.attributes.OBJECTID)
        handlers.setEditTxModalOpen(true)
      },

      onLineClick: (info) => {
        console.log("Line clicked:", info)
        handlers.setLineId(info.attributes.OBJECTID)
        handlers.setEditLineModalOpen(true)
      },
    },
    center
  )

  return { app, cleanup, switchBasemap, refreshView }
}

function Project() {
  const router = useRouter()
  const isReady = router.isReady
  const id = router.query.id as string | undefined

  const projectId = id ? Number(id) : null

  const mapRef = useRef<HTMLDivElement>(null)
  const baseMapSwitcher = useRef<(name: string) => void>(null)

  const [txId, setTxId] = useState<number | null>(null)
  const [poleId, setPoleId] = useState<number | null>(null)
  const [lineId, setLineId] = useState<number | null>(null)

  const [editTXModalOpen, setEditTxModalOpen] = useState(false)
  const [editPoleModalOpen, setEditPoleModalOpen] = useState(false)
  const [editLineModalOpen, setEditLineModalOpen] = useState(false)

  const [{ data: nfData, fetching: nfFetching, error: nfError }] = useQuery({
    query: projectNewestFeatureQuery,
    variables: { projectId },
    pause: !isReady || !projectId,
  })

  useEffect(() => {
    if (!isReady || !mapRef.current || !nfData) return

    let cleanupFn: () => void

    const raw = nfData?.project?.newest_point
    const [lonStr, latStr] = raw ? raw.replace(/"/g, "").split(",") : []

    const center = raw
      ? ([Number(lonStr), Number(latStr)] as [number, number])
      : undefined

    loadMap(
      mapRef.current,
      {
        setEditTxModalOpen,
        setTxId,
        setPoleId,
        setEditPoleModalOpen,
        setLineId,
        setEditLineModalOpen,
      },
      center
    )
      .then(({ cleanup, switchBasemap }) => {
        baseMapSwitcher.current = switchBasemap

        cleanupFn = cleanup
      })
      .catch((err) => {
        console.error("Error initializing map:", err)
      })

    return () => cleanupFn?.()
  }, [isReady, nfData])

  const { engineer } = useEngineer()

  const [opened, setOpened] = useState(false)
  const { refreshFn } = useDashboardRefresh()

  const [loadingStart, setLoadingStart] = useState(false)
  const [loadingComplete, setLoadingComplete] = useState(false)
  const [loadingCommission, setLoadingCommission] = useState(false)

  const [{ data, fetching, error }] = useQuery({
    query: projectQuery,
    variables: { projectId },
    pause: !isReady || !projectId,
  })

  const [{ data: mData, fetching: mFetching, error: mError }, reexecuteQuery] =
    useQuery({
      query: milestonesQuery,
      variables: { projectId },
      pause: !isReady || !projectId,
    })

  const handleOnClose = () => {
    setOpened(false)
  }

  const handleStartProject = async () => {
    try {
      setLoadingStart(true)

      const variables = {
        input: {
          id: Number(id),
          start_date: new Date().toDateString(),
        },
      }

      const result = await urqlClient
        .mutation(updateProjectDates, variables)
        .toPromise()

      if (result.error) {
        throw new Error(result.error.message)
      }

      notifications.show({
        message: "Project updated status to `In Progress` ",
        color: "green",
      })
    } catch (err: any) {
      notifications.show({
        message: `Failed to update project status: ${err.message}`,
        color: "red",
      })
    } finally {
      setLoadingStart(false)
      refreshFn?.()
    }
  }

  const handleCompleteProject = async () => {
    try {
      setLoadingComplete(true)

      const variables = {
        input: {
          id: Number(id),
          completion_date: new Date().toDateString(),
        },
      }

      const result = await urqlClient
        .mutation(updateProjectDates, variables)
        .toPromise()

      if (result.error) {
        throw new Error(result.error.message)
      }

      notifications.show({
        message: "Project updated status to `Completed` ",
        color: "green",
      })
    } catch (err: any) {
      notifications.show({
        message: `Failed to update project status: ${err.message}`,
        color: "red",
      })
    } finally {
      setLoadingComplete(false)
      refreshFn?.()
    }
  }

  const handleCommissionProject = async () => {
    try {
      setLoadingCommission(true)

      const variables = {
        input: {
          id: Number(id),
          commission_date: new Date().toDateString(),
        },
      }

      const result = await urqlClient
        .mutation(updateProjectDates, variables)
        .toPromise()

      if (result.error) {
        throw new Error(result.error.message)
      }

      notifications.show({
        message: "Project updated status to `Commissioned` ",
        color: "green",
      })
    } catch (err: any) {
      notifications.show({
        message: `Failed to update project status: ${err.message}`,
        color: "red",
      })
    } finally {
      setLoadingCommission(false)
      refreshFn?.()
    }
  }

  if (fetching || mFetching)
    return (
      <div className="w-full justify-center h-screen flex items-center">
        <Loader size="lg" className="m-20" />
      </div>
    )
  if (error || mError)
    return (
      <div className="w-full justify-center h-screen flex items-center">
        <span className="text-red-500">An error occured! </span>
      </div>
    )

  if (!data?.project) {
    return (
      <div className="w-full justify-center h-screen flex items-center">
        <Loader size="lg" />
      </div>
    )
  }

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
                .map((n: string) => n.charAt(0))
                .join("")}
            </Avatar>
          </Link>
        )}
      </div>

      {/* Project Header */}
      <div className="flex space-x-2 px-4 items-center">
        <ActionIcon variant="transparent" onClick={router.back}>
          &larr;
        </ActionIcon>

        <h1 className="text-[1rem] font-bold">{data.project.name}</h1>
      </div>
      <div className="px-8 flex justify-between py-4 items-center">
        <span>Status:</span>
        <Badge
          color={colorMap[data.project.status as ProjectStatus] ?? "gray"}
          variant="light"
          size="xs"
          radius={"xs"}
        >
          {data.project.status}
        </Badge>
      </div>

      {/* Map */}
      <div className="relative  w-full justify-self-center">
        <div
          className="absolute top-3 right-3 z-50 flex flex-col gap-2 p-2 
               bg-white/80 backdrop-blur-md shadow-lg rounded-lg"
        >
          {/* Basemap Menu */}
          <Menu shadow="md" width={180} position="left-start">
            <Menu.Target>
              <Tooltip label="Basemap switcher">
                <Button
                  w={32}
                  h={32}
                  p={0}
                  size="xs"
                  variant="filled"
                  color="gray"
                >
                  <IconLayersDifference size={16} />
                </Button>
              </Tooltip>
            </Menu.Target>

            <Menu.Dropdown>
              <Menu.Label>Basemaps</Menu.Label>

              <Menu.Item
                onClick={() => baseMapSwitcher.current?.("streets-vector")}
              >
                Streets
              </Menu.Item>

              <Menu.Item onClick={() => baseMapSwitcher.current?.("satellite")}>
                Satellite
              </Menu.Item>

              <Menu.Item
                onClick={() => baseMapSwitcher.current?.("dark-gray-vector")}
              >
                Dark Gray
              </Menu.Item>

              <Menu.Item
                onClick={() => baseMapSwitcher.current?.("topo-vector")}
              >
                Topographic
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </div>

        {/*  Map Container */}
        <div
          ref={mapRef}
          className="h-[70vh] w-full rounded-lg overflow-hidden"
        />
      </div>

      {/* Milestones */}

      <div className="p-4 mt-4">
        <h1 className="text-[1.3rem] font-bold">Milestones</h1>

        <br />

        {mData?.milestonesByProject.length > 0 && (
          <Timeline active={0} bulletSize={25}>
            {mData?.milestonesByProject.map((milestone: Milestone) => (
              <Timeline.Item
                title={
                  <div className="flex space-x-4 items-center">
                    <span className="text-gray-500">
                      {moment(
                        new Date(parseInt(milestone.creation_date))
                      ).format("Do MMM YYYY")}
                    </span>
                  </div>
                }
              >
                <br />
                <ScrollArea
                  type="always"
                  offsetScrollbars
                  scrollbarSize={8}
                  style={{ width: "100%" }}
                >
                  <Group wrap="nowrap" gap="md" style={{ paddingBottom: 10 }}>
                    {safeParseImages(milestone.images).map(
                      (src: string, i: number) => (
                        <Image
                          key={i}
                          src={src}
                          alt={`preview-${i}`}
                          width={150}
                          height={100}
                          style={{ flexShrink: 0 }}
                        />
                      )
                    )}
                  </Group>
                </ScrollArea>

                <strong>Remarks</strong>
                <br />

                <span>{milestone?.remarks}</span>
              </Timeline.Item>
            ))}
          </Timeline>
        )}

        <div className="w-full justify-center h-[300px] flex items-center">
          <Button size="xs" onClick={() => setOpened(true)}>
            + Add milestone
          </Button>
        </div>

        <AddMilestoneModal
          opened={opened}
          onClose={handleOnClose}
          project={Number(id)}
          refreshMilestones={() =>
            reexecuteQuery({ requestPolicy: "network-only" })
          }
        />

        {/* Status changing / Actions */}
        <div className="flex-col space-y-4">
          {data.project.start_date ? (
            <div className="justify-between flex px-8 space-x-8 w-full items-center">
              <p className="font-bold">Start Date :</p>
              <p>
                {moment(new Date(data.project.start_date)).format(
                  "Do MMM YYYY"
                )}
              </p>
            </div>
          ) : (
            <Button
              fullWidth
              onClick={handleStartProject}
              loading={loadingStart}
              disabled={loadingStart}
            >
              Mark project as started
            </Button>
          )}

          {data.project.completion_date ? (
            <div className="justify-between flex px-8 space-x-8 w-full items-center">
              <p className="font-bold">Completion Date :</p>
              <p>
                {moment(new Date(data.project.completion_date)).format(
                  "Do MMM YYYY"
                )}
              </p>
            </div>
          ) : (
            <Button
              fullWidth
              onClick={handleCompleteProject}
              loading={loadingComplete}
              disabled={loadingComplete || !data.project.start_date}
            >
              Mark project as complete
            </Button>
          )}

          {data.project.commission_date ? (
            <div className="justify-between flex px-8 space-x-8 w-full items-center">
              <p className="font-bold">Commission Date :</p>
              <p>
                {moment(new Date(data.project.commission_date)).format(
                  "Do MMM YYYY"
                )}
              </p>
            </div>
          ) : (
            <Button
              fullWidth
              onClick={handleCommissionProject}
              loading={loadingCommission}
              disabled={loadingCommission || !data.project.completion_date}
            >
              Mark project as commissioned
            </Button>
          )}
        </div>
      </div>

      {txId !== null && (
        <EditTxModal
          modalOpened={editTXModalOpen}
          onCloseEditTx={() => {
            setEditTxModalOpen(false)
            setTxId(null)
          }}
          txId={txId}
        />
      )}

      {poleId !== null && (
        <EditPoleModal
          modalOpened={editPoleModalOpen}
          onCloseEditPole={() => {
            setEditPoleModalOpen(false)
            setPoleId(null)
          }}
          poleId={poleId}
        />
      )}

      {lineId !== null && (
        <EditLineModal
          modalOpened={editLineModalOpen}
          onCloseEditLine={() => {
            setEditLineModalOpen(false)
            setLineId(null)
          }}
          lineId={lineId}
        />
      )}
    </div>
  )
}

export default Project
