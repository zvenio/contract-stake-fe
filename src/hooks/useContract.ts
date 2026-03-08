import { useMemo } from "react"
import { Contract } from "ethers"
import { useChainId } from "wagmi"
import { StakeContractAddress } from "../utils/env"
import { stakeAbi } from '../assets/abis/stake'
import { useEthersSigner } from "../utils/ethers"

export function useStakeContract() {
  const chainId = useChainId()
  const signer = useEthersSigner({ chainId })

  return useMemo(
    () => (signer ? new Contract(StakeContractAddress, stakeAbi, signer) : null),
    [signer],
  )
}
