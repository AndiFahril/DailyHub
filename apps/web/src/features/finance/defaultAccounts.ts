import { defaultColor } from '../../styles/palette'
import { uid } from '@dailyhub/shared/domain/schema'
export function defaultAccounts() {
  const defaultWallet = {
    id: uid(),
    name: 'Tunai',
    type: 'Tunai' as const,
    opening: 0,
    kind: 'wallet' as const,
  }
  const defaultCategory = {
    id: uid(),
    name: 'Umum',
    parent: '',
    icon: 'Wallet',
    color: defaultColor(),
    archived: false,
    kind: 'category' as const,
  }
  return { defaultWallet, defaultCategory }
}
