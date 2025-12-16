export const createMilestoneMutation = `
mutation CreateMilestone($input: MilestoneInput!) {
  createMilestone(input: $input) {
    id
  }
}
`

export const updateProjectDates = `
mutation UpdateProjectDates($input: UpdateProjectDatesInput!) {
  updateProjectDates(input: $input) {
    id
  }
}
`
