export interface Region {
  name: string
  objectid: number
}

export interface Engineer {
  id: number
  full_name: string
  email: string
  phone_number: string
  regions: Region[]
}

export interface EngineersQueryResponse {
  engineers: Engineer[]
}

export interface Milestone {
  id: number
  images: string
  remarks: string
  creation_date: string
}

export type ProjectStatus =
  | "created"
  | "in progress"
  | "completed"
  | "commissioned"
  | "paused"

export interface AddMilestoneModalProps {
  opened: boolean
  onClose: () => void
  project: number
  refreshMilestones: () => void
}

export interface EditTxModalProps {
  modalOpened: boolean
  onCloseEditTx: () => void
  txId: number | null
}

export interface EditPoleModalProps {
  modalOpened: boolean
  onCloseEditPole: () => void
  poleId: number | null
}

export interface EditLineModalProps {
  modalOpened: boolean
  onCloseEditLine: () => void
  lineId: number | null
}

export interface Material {
  id: number
  name: string
  unit: string
  quantity: number
}

export interface MaterialState {
  ms_id: number
  name: string
  unit: string
  quantity: number
}

interface Contractor {
  full_name: string
}

export interface Project {
  id: number
  name: string
  status: ProjectStatus
  contractor: Contractor
}

export interface ProjectsByStatusItem {
  name: ProjectStatus
  value: number
}
