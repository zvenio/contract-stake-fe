
import { useCallback, useMemo } from "react"
import { useReadContract, useWriteContract } from "wagmi"
import { StakeContractAddress } from "../utils/env"
import { stakeAbi } from '../assets/abis/stake'

const stakeContractConfig = {
  abi: stakeAbi,
  address: StakeContractAddress,
} as const

type QueryOptions = {
  enabled?: boolean
  refetchInterval?: number
}

type StakeReadFunctionName = Extract<
  (typeof stakeAbi)[number],
  { type: 'function'; stateMutability: 'view' | 'pure' }
>['name']

/** 读取合约 */
export function useReadStakeContract<T extends StakeReadFunctionName>(
  functionName: T,
  args?: readonly unknown[],
  queryOptions?: QueryOptions,
) {
  return useReadContract({
    ...stakeContractConfig,
    functionName,
    args: args as any,
    query: queryOptions,
  } as any) as ReturnType<typeof useReadContract<typeof stakeAbi, T, any>>
}

/**
 * 合约写入 hook，将所有写方法收敛到 write 对象，统一对外暴露写状态
 */
export function useWriteStakeContract() {
  const { writeContractAsync, ...rest } = useWriteContract()

  const depositETH = useCallback(
    (value: bigint) =>
      writeContractAsync({
        ...stakeContractConfig,
        functionName: 'depositETH',
        args: [],
        value,
      }),
    [writeContractAsync],
  )

  const claim = useCallback(
    (pid: number) =>
      writeContractAsync({
        ...stakeContractConfig,
        functionName: 'claim',
        args: [BigInt(pid)],
      }),
    [writeContractAsync],
  )

  const unstake = useCallback(
    (pid: number, amount: bigint) =>
      writeContractAsync({
        ...stakeContractConfig,
        functionName: 'unstake',
        args: [BigInt(pid), amount],
      }),
    [writeContractAsync],
  )

  const withdraw = useCallback(
    (pid: number) =>
      writeContractAsync({
        ...stakeContractConfig,
        functionName: 'withdraw',
        args: [BigInt(pid)],
      }),
    [writeContractAsync],
  )

  const writeStakeContract = useMemo(() => ({ depositETH, claim, unstake, withdraw }), [depositETH, claim, unstake, withdraw])

  return { writeStakeContract, ...rest }
}
