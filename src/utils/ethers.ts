/*
 * @Author: 赵泽文
 * @Date: 2026-03-07 23:20:38
 * @LastEditors: 赵泽文
 * @LastEditTime: 2026-03-08 15:54:59
 * @Description: file content
 */
import { useMemo } from "react";
import { BrowserProvider, JsonRpcSigner } from "ethers";
import { useConnectorClient } from "wagmi";

export function useEthersSigner({ chainId }: { chainId: number }) {
  const { data: client } = useConnectorClient({ chainId });

  return useMemo(() => {
    if (!client) return undefined;
    const { transport, chain, account } = client;

    const provider = new BrowserProvider(transport, {
      chainId: chain?.id,
      name: chain?.name,
    })
    return new JsonRpcSigner(provider, account.address);
  }, [client])
}