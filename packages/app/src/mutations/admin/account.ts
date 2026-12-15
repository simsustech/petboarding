import { PETBOARDING_ACCOUNT_ROLES } from '@petboarding/tools/constants'
import { useMutation } from '@pinia/colada'
import { trpc } from '../../trpc.js'

export const useAdminAccountAddRoleMutation = () => {
  const { ...rest } = useMutation({
    mutation: ({ id, role }: { id: number; role: PETBOARDING_ACCOUNT_ROLES }) =>
      trpc.admin.addRole.mutate({ id, role })
  })
  return {
    ...rest
  }
}

export const useAdminAccountRemoveAddRoleMutation = () => {
  const { ...rest } = useMutation({
    mutation: ({ id, role }: { id: number; role: PETBOARDING_ACCOUNT_ROLES }) =>
      trpc.admin.removeRole.mutate({ id, role })
  })
  return {
    ...rest
  }
}

/**
 * An account for a colleague: the email, the name the list shows, the roles, and the credential
 * they sign in with. A duplicate email comes back as the API's sentence, which is what the dialog
 * shows rather than a generic failure.
 */
export const useAdminCreateAccountMutation = () => {
  const { ...rest } = useMutation({
    mutation: (account: {
      email: string
      name: string
      roles: PETBOARDING_ACCOUNT_ROLES[]
      password: string
    }) => trpc.admin.createAccount.mutate(account)
  })
  return { ...rest }
}

/** A new credential for an account that cannot get in. */
export const useAdminResetAccountPasswordMutation = () => {
  const { ...rest } = useMutation({
    mutation: (payload: { email: string; password: string }) =>
      trpc.admin.resetAccountPassword.mutate(payload)
  })
  return { ...rest }
}
