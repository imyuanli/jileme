export type CurrentUser = {
  id: string
  email: string
}

export type LoginRequest = {
  email: string
  password: string
}

export type LoginResponse = {
  email: string
}
