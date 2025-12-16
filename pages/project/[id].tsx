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
  const { id } = router.query

  const mapRef = useRef<HTMLDivElement>(null)
  const baseMapSwitcher = useRef<(name: string) => void>(null)

  const [editTXModalOpen, setEditTxModalOpen] = useState(false)
  const [txId, setTxId] = useState<number | null>()

  const [editPoleModalOpen, setEditPoleModalOpen] = useState(false)
  const [poleId, setPoleId] = useState<number | null>()

  const [editLineModalOpen, setEditLineModalOpen] = useState(false)
  const [lineId, setLineId] = useState<number | null>()

  const [{ data: nfData, fetching: nfFetching, error: nfError }] = useQuery({
    query: projectNewestFeatureQuery,
    variables: { projectId: Number(id) },
    pause: !id,
  })

  useEffect(() => {
    let cleanupFn: () => void

    if (mapRef.current) {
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
    }

    return () => cleanupFn?.()
  }, [])

  const { engineer } = useEngineer()

  const [opened, setOpened] = useState(false)
  const { refreshFn } = useDashboardRefresh()

  const [loadingStart, setLoadingStart] = useState(false)
  const [loadingComplete, setLoadingComplete] = useState(false)
  const [loadingCommission, setLoadingCommission] = useState(false)

  const [{ data, fetching, error }] = useQuery({
    query: projectQuery,
    variables: { projectId: Number(id) },
    pause: !id,
  })

  const [{ data: mData, fetching: mFetching, error: mError }, reexecuteQuery] =
    useQuery({
      query: milestonesQuery,
      variables: { projectId: Number(id) },
      pause: !id,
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

        {Number(id) && (
          <AddMilestoneModal
            opened={opened}
            onClose={handleOnClose}
            project={Number(id)}
            refreshMilestones={() =>
              reexecuteQuery({ requestPolicy: "network-only" })
            }
          />
        )}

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

      <EditTxModal
        modalOpened={editTXModalOpen}
        onCloseEditTx={() => {
          setEditTxModalOpen(false)
          setTxId(null)
        }}
        txId={txId as number}
      />

      <EditPoleModal
        modalOpened={editPoleModalOpen}
        onCloseEditPole={() => {
          setEditPoleModalOpen(false)
          setPoleId(null)
        }}
        poleId={poleId as number}
      />

      <EditLineModal
        modalOpened={editLineModalOpen}
        onCloseEditLine={() => {
          setEditLineModalOpen(false)
          setLineId(null)
        }}
        lineId={lineId as number}
      />
    </div>
  )
}

export default Project

const AddMilestoneModal = ({
  opened,
  onClose,
  project,
  refreshMilestones,
}: AddMilestoneModalProps) => {
  const [remarks, setRemarks] = useState("")
  const [loading, setLoading] = useState(false)

  const uploadedUrlsRef = useRef<string[]>([])
  const remarksRef = useRef("")

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setRemarks(e.currentTarget.value)
    remarksRef.current = e.currentTarget.value
  }

  const handleSubmit = async () => {
    try {
      const variables = {
        input: {
          images: JSON.stringify(uploadedUrlsRef.current),
          project_id: project,
          remarks: remarksRef.current,
        },
      }

      console.log("Submitting milestone:", variables)

      const result = await urqlClient
        .mutation(createMilestoneMutation, variables)
        .toPromise()

      if (result.error) {
        throw new Error(result.error.message)
      }

      setRemarks("")
      uploadedUrlsRef.current = []

      notifications.show({
        message: "Milestone successfully uploaded",
        color: "green",
      })

      refreshMilestones()
    } catch (err: any) {
      console.error("Error uploading milestone:", err)

      notifications.show({
        message: `Failed to upload milestone: ${err.message}`,
        color: "red",
      })
    }
    {
      setLoading(false)
      onClose()
    }
  }

  return (
    <Modal
      centered
      opened={opened}
      onClose={onClose}
      closeOnClickOutside={false}
      title={<span className="font-bold text-[1.6rem]">Add milestone</span>}
    >
      <div className="p-4">
        <Textarea
          label="Remarks"
          placeholder="Enter your remark here"
          value={remarks}
          onChange={handleChange}
          minRows={3}
        />
        <br />

        <CldUploadWidget
          options={{ sources: ["local"] }}
          uploadPreset="rerec_pmt"
          onSuccess={(result) => {
            let info = result.info as CloudinaryUploadWidgetInfo
            uploadedUrlsRef.current.push(info.secure_url)
          }}
          onQueuesEnd={async (result, { widget }) => {
            handleSubmit()
            widget.close()
          }}
        >
          {({ open }) => {
            function handleOnClick() {
              setLoading(true)
              open()
            }

            return (
              <Button
                loading={loading}
                disabled={loading}
                onClick={handleOnClick}
              >
                Upload photos and submit
              </Button>
            )
          }}
        </CldUploadWidget>
      </div>
    </Modal>
  )
}

const EditTxModal = ({
  modalOpened,
  onCloseEditTx,
  txId,
}: EditTxModalProps) => {
  const [materialsState, setMaterialsState] = useState<MaterialState[]>([])

  const [{ data, fetching, error }] = useQuery({
    query: getTransformerMaterialsQuery,
    variables: {
      transformerId: txId,
    },
    pause: !txId,
  })

  useEffect(() => {
    if (data?.getTransformerMaterials) {
      setMaterialsState(
        data.getTransformerMaterials.map((m: any) => ({
          ms_id: m.id,
          name: m.name,
          unit: m.unit,
          quantity: m.quantity,
        }))
      )
    }
  }, [data])

  const handleOnClose = () => {
    setMaterialsState([])
    onCloseEditTx()
  }

  return (
    <Modal
      opened={modalOpened}
      onClose={handleOnClose}
      title={<h1 className="font-bold text-2xl">Transformer {txId}</h1>}
      centered
    >
      <div className="space-y-2">
        <br />
        {fetching && (
          <div className="flex justify-center">
            <Loader />
          </div>
        )}

        {error && <p className="text-red-500">{error.message}</p>}

        {materialsState.length > 0 && (
          <div className="space-y-3">
            <Divider label="Materials and Services" />
            {materialsState.map((m) => (
              <div
                key={m.ms_id}
                className="flex items-center justify-between p-3"
              >
                <div>
                  <p className="font-semibold">{m.name}</p>
                </div>

                <p>
                  {m.quantity} {m.unit}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  )
}

const EditPoleModal = ({
  modalOpened,
  onCloseEditPole,
  poleId,
}: EditPoleModalProps) => {
  const [materialsState, setMaterialsState] = useState<MaterialState[]>([])

  const [{ data, fetching, error }] = useQuery({
    query: getPoleMaterialsQuery,
    variables: {
      poleId: poleId,
    },
    pause: !poleId,
  })

  useEffect(() => {
    if (data?.getPoleMaterials) {
      setMaterialsState(
        data.getPoleMaterials.map((m: any) => ({
          ms_id: m.id,
          name: m.name,
          unit: m.unit,
          quantity: m.quantity,
        }))
      )
    }
  }, [data])

  const handleOnClose = () => {
    setMaterialsState([])
    onCloseEditPole()
  }

  return (
    <Modal
      opened={modalOpened}
      onClose={handleOnClose}
      title={<h1 className="font-bold text-2xl">Pole {poleId}</h1>}
      centered
    >
      <div className="space-y-2">
        <br />
        {fetching && (
          <div className="flex justify-center">
            <Loader />
          </div>
        )}

        {materialsState.length > 0 && (
          <>
            <div className="space-y-3">
              <Divider label="Materials and Services" />
              {materialsState.map((m) => (
                <div
                  key={m.ms_id}
                  className="flex items-center justify-between p-3"
                >
                  <div>
                    <p className="font-semibold">{m.name}</p>
                  </div>
                  <p>
                    {m.quantity} {m.unit}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}

const EditLineModal = ({
  modalOpened,
  onCloseEditLine,
  lineId,
}: EditLineModalProps) => {
  const [materialsState, setMaterialsState] = useState<MaterialState[]>([])

  const [{ data, fetching, error }] = useQuery({
    query: getLineMaterialsQuery,
    variables: {
      lineId: lineId,
    },
    pause: !lineId,
  })

  useEffect(() => {
    if (data?.getLineMaterials) {
      setMaterialsState(
        data.getLineMaterials.map((m: any) => ({
          ms_id: m.id,
          name: m.name,
          unit: m.unit,
          quantity: m.quantity,
        }))
      )
    }
  }, [data])

  const handleOnClose = () => {
    setMaterialsState([])
    onCloseEditLine()
  }

  return (
    <Modal
      opened={modalOpened}
      onClose={handleOnClose}
      title={<h1 className="font-bold text-2xl">Line {lineId}</h1>}
      centered
    >
      <div className="space-y-2">
        <br />
        {fetching && (
          <div className="flex justify-center">
            <Loader />
          </div>
        )}

        {materialsState.length > 0 && (
          <>
            <div className="space-y-3">
              <Divider label="Materials and Services" />
              {materialsState.map((m) => (
                <div
                  key={m.ms_id}
                  className="flex items-center justify-between p-3"
                >
                  <div>
                    <p className="font-semibold">{m.name}</p>
                  </div>

                  <p>
                    {m.quantity} {m.unit}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}
