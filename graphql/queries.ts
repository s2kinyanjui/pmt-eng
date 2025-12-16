export const engineersQuery = `
    query Engineers {
  engineers {
    regions {
      name
      objectid
    }
    email
    full_name
    id
    phone_number
  }
}
`

export const projectsByStatusQuery = `
query ProjectsByStatus($engineerId: Int!) {
  projectsByStatusEngineer(engineer_id: $engineerId) {
    name
    value
  }
}
`
export const projectsByEngineerQuery = `
query ProjectsByEngineer($engineerId: Int!) {
  projectsByEngineer(engineer_id: $engineerId) {
    name
    id
    contractor {
      full_name
    }
    status
  }
}`

export const projectQuery = `
query Project($projectId: Int!) {
  project(id: $projectId) {
    commission_date
    completion_date
    contractor {
      full_name
      phone_number
    }
    creation_date
    name
    project_cost
    project_length
    start_date
    status
  }
}
`
export const milestonesQuery = `
query MilestonesByProject($projectId: Int!) {
  milestonesByProject(project_id: $projectId) {
    images
    project_id
    remarks
    creation_date
  }
}
`

export const getTransformerMaterialsQuery = `
query GetTransformerMaterials($transformerId: Int!) {
  getTransformerMaterials(transformer_id: $transformerId) {
    id
    name
    quantity
    unit
    unit_cost
  }
}`

export const getPoleMaterialsQuery = `
query GetPoleMaterials($poleId: Int!) {
  getPoleMaterials(pole_id: $poleId) {
    id
    name
    quantity
    unit
    unit_cost
  }
}
`

export const getLineMaterialsQuery = `
query GetLineMaterials($lineId: Int!) {
  getLineMaterials(line_id: $lineId) {
    id
    name
    quantity
    unit
    unit_cost
  }
}`

export const projectNewestFeatureQuery = ` 
 query Project($projectId: Int!) {
  project(id: $projectId) {
    newest_point
  }
}`
