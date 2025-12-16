import { Button, Modal, Textarea } from "@mantine/core"

import React, { useRef, useState } from "react"

import { CldUploadWidget, CloudinaryUploadWidgetInfo } from "next-cloudinary"

import {
  createMilestoneMutation,
  updateProjectDates,
} from "@/graphql/mutations"
import { notifications } from "@mantine/notifications"

import { AddMilestoneModalProps } from "@/types"

import { urqlClient } from "@/pages/_app"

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

export default AddMilestoneModal
