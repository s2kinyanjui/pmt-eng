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
