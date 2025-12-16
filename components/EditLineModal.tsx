import { getLineMaterialsQuery } from "@/graphql/queries"
import { Divider, Loader, Modal } from "@mantine/core"

import { useEffect, useState } from "react"
import { useQuery } from "urql"

import { EditLineModalProps, MaterialState } from "@/types"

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

export default EditLineModal
