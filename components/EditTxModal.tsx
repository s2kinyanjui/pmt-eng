import { getTransformerMaterialsQuery } from "@/graphql/queries"
import { Divider, Loader, Modal } from "@mantine/core"

import { useEffect, useState } from "react"
import { useQuery } from "urql"

import { EditTxModalProps, MaterialState } from "@/types"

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

export default EditTxModal
