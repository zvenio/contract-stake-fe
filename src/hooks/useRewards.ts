import { useCallback, useEffect, useState, useMemo } from 'react';
import { useAccount } from 'wagmi';
import { formatUnits } from 'viem';
import { useReadStakeContract } from './useContract';
import { Pid } from '../utils';
import { addMetaNodeToMetaMask } from '../utils/metamask';
import { retryWithDelay } from '../utils/retry';

export type RewardsData = {
  pendingReward: string;
  stakedAmount: string;
  lastUpdate: number;
};

type UserData = [bigint, bigint, bigint]; // [stAmount, finishedMetaNode, pendingMetaNode]

type PoolData = [string, bigint, bigint, bigint, bigint, bigint, bigint]; // [stTokenAddress, poolWeight, lastRewardBlock, accMetaNodePerST, stTokenAmount, minDepositAmount, unstakeLockedBlocks]

const useRewards = () => {
  const { address, isConnected } = useAccount();

  const { data: poolDataRes, refetch: refetchPoolData } = useReadStakeContract('pool', [Pid]);
  const poolData = useMemo(() => {
    if (poolDataRes == null) return {
      poolWeight: '0',
      lastRewardBlock: '0',
      accMetaNodePerShare: '0'
    };
    return {
      poolWeight: formatUnits(poolDataRes[1] as bigint || BigInt(0), 18),
      lastRewardBlock: formatUnits(poolDataRes[2] as bigint || BigInt(0), 18),
      accMetaNodePerShare: formatUnits(poolDataRes[3] as bigint || BigInt(0), 18),
      stTokenAmount: formatUnits(poolDataRes[4] as bigint || BigInt(0), 18),
      minDepositAmount: formatUnits(poolDataRes[5] as bigint || BigInt(0), 18),
      unstakeLockedBlocks: formatUnits(poolDataRes[6] as bigint || BigInt(0), 18),
      stTokenAddress: poolDataRes[0] as string
    }
  }, [poolDataRes]);

  const { data: metaNodeAddressRes, refetch: refetchMetaNodeAddress } = useReadStakeContract('MetaNode');
  const metaNodeAddress = useMemo(() => {
    if (metaNodeAddressRes == null) return '';
    return metaNodeAddressRes as string;
  }, [metaNodeAddressRes]);

  const { data: userDataRes, refetch: refetchUserData, isLoading: isLoadingUserData } = useReadStakeContract('user', [Pid, address]);
  const { data: stakedAmountRes, refetch: refetchStakedAmount, isLoading: isLoadingStakedAmount } = useReadStakeContract('stakingBalance', [Pid, address]);
  
  const refetchRewardsData = useCallback(() => {
    refetchUserData();
    refetchStakedAmount();
  }, [refetchUserData, refetchStakedAmount]);
  
  const rewardsData: RewardsData = useMemo(() => {
    if (userDataRes == null || stakedAmountRes == null) return {
      pendingReward: '0',
      stakedAmount: '0',
      lastUpdate: 0
    };
    return {
      pendingReward: formatUnits(userDataRes[2] as bigint || BigInt(0), 18),
      stakedAmount: formatUnits(stakedAmountRes as bigint || BigInt(0), 18),
      lastUpdate: Date.now()
    };
  }, [userDataRes, stakedAmountRes]);

  // 初始加载
  useEffect(() => {
    if (isConnected && address) {
      refetchRewardsData();
      refetchPoolData();
      refetchMetaNodeAddress();
    }
  }, [isConnected, address]);

  // 定期刷新数据（每60秒）
  useEffect(() => {
    if (!isConnected || !address) return;

    const interval = setInterval(() => {
      refetchRewardsData();
    }, 60000); // 60秒

    return () => clearInterval(interval);
  }, [isConnected, address]);

  // 手动刷新
  const refresh = useCallback(() => {
    refetchRewardsData();
  }, [refetchRewardsData]);

  const loading = useMemo(() => {
    return isLoadingUserData || isLoadingStakedAmount;
  }, [isLoadingUserData, isLoadingStakedAmount]);

  // 添加MetaNode代币到MetaMask
  const addMetaNodeToWallet = useCallback(async () => {
    if (!metaNodeAddress) {
      console.error('MetaNode地址未获取到');
      return false;
    }

    try {
      return await addMetaNodeToMetaMask(metaNodeAddress);
    } catch (error) {
      console.error('添加MetaNode到钱包失败:', error);
      return false;
    }
  }, [metaNodeAddress]);

  return {
    rewardsData,
    loading,
    poolData,
    metaNodeAddress,
    refresh,
    addMetaNodeToWallet,
    canClaim: parseFloat(rewardsData.pendingReward) > 0
  };
};

export default useRewards; 