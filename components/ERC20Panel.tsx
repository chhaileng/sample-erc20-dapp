"use client";

import { useState } from "react";
import {
  useConnection,
  useConnect,
  useConnectors,
  useDisconnect,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
  useChainId,
  useSwitchChain,
} from "wagmi";
import { isAddress } from "viem";
import abiFile from "@/myabi.json";

const CONTRACT_ADDRESS = "0xAb1819D025EFb82E6D85d76A972319Fe222d816f" as const;
const ABI = abiFile.output.abi;

export function ERC20Panel() {
  const { address, isConnected, chain } = useConnection();
  const { mutate: connect } = useConnect();
  const connectors = useConnectors();
  const { mutate: disconnect } = useDisconnect();
  const chainId = useChainId();
  const { mutateAsync: switchChainAsync } = useSwitchChain();
  const SEPOLIA_ID = 11_155_111;

  const [transferTo, setTransferTo] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [approveSpender, setApproveSpender] = useState("");
  const [approveAmount, setApproveAmount] = useState("");
  const [lookupAddress, setLookupAddress] = useState("");
  const [copied, setCopied] = useState(false);
  const [transferError, setTransferError] = useState("");

  function copyAddress() {
    if (!address) return;
    navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // Read: token name
  const { data: tokenName } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: ABI,
    functionName: "name",
  });

  // Read: token symbol
  const { data: tokenSymbol } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: ABI,
    functionName: "symbol",
  });

  // Read: decimals
  const { data: decimals } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: ABI,
    functionName: "decimals",
  });

  // Read: total supply
  const { data: totalSupply, refetch: refetchSupply } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: ABI,
    functionName: "totalSupply",
  });

  // Read: balance of connected wallet
  const { data: balance, refetch: refetchBalance } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  // Read: balance of arbitrary address
  const { data: lookupBalance, refetch: refetchLookup, isFetching: isLookupFetching } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: ABI,
    functionName: "balanceOf",
    args: [lookupAddress as `0x${string}`],
    query: { enabled: false },
  });

  // Write: transfer & approve
  const { mutate: writeContract, data: txHash, isPending } = useWriteContract();
  const { isLoading: isTxConfirming, isSuccess: isTxSuccess } =
    useWaitForTransactionReceipt({ hash: txHash });

  async function handleTransfer() {
    if (!transferTo || !transferAmount) return;
    setTransferError("");
    const amount = BigInt(transferAmount);
    if (balance !== undefined && amount > (balance as bigint)) {
      setTransferError(`Insufficient balance. Max: ${(balance as bigint).toString()}`);
      return;
    }
    if (chainId !== SEPOLIA_ID) await switchChainAsync({ chainId: SEPOLIA_ID });
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: ABI,
      functionName: "transfer",
      args: [transferTo as `0x${string}`, amount],
    });
  }

  async function handleApprove() {
    if (!approveSpender || !approveAmount) return;
    if (chainId !== SEPOLIA_ID) await switchChainAsync({ chainId: SEPOLIA_ID });
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: ABI,
      functionName: "approve",
      args: [approveSpender as `0x${string}`, BigInt(approveAmount)],
    });
  }

  return (
    <div className="flex flex-col gap-6 w-full max-w-lg font-sans">
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
        <h2 className="text-lg font-semibold mb-1">
          {(tokenName as string) ?? "…"} ({(tokenSymbol as string) ?? "…"})
        </h2>
        <p className="text-sm text-zinc-500">Contract: {CONTRACT_ADDRESS}</p>
        <p className="text-sm text-zinc-500">Network: {chain ? chain.name : "Not connected"}</p>
      </div>

      <div className="flex flex-col gap-2">
        {!isConnected ? (
          connectors.map((c) => (
            <button
              key={c.id}
              onClick={() => connect({ connector: c })}
              className="h-11 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
            >
              Connect with {c.name}
            </button>
          ))
        ) : (
          <div className="flex gap-2">
            <button
              onClick={copyAddress}
              className="h-11 flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors text-left"
            >
              {copied ? "Copied!" : `${address?.slice(0, 6)}…${address?.slice(-4)}`}
            </button>
            <button
              onClick={() => disconnect()}
              className="h-11 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              Disconnect
            </button>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 flex flex-col gap-3">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Read</h3>

        <div className="flex items-center justify-between">
          <span className="text-sm">My Balance</span>
          <div className="flex items-center gap-2">
            <span className="text-sm font-mono">{balance as bigint | undefined} {(tokenSymbol as string) ?? ""}</span>
            <button
              onClick={() => refetchBalance()}
              disabled={!isConnected}
              className="h-8 rounded-md bg-zinc-100 dark:bg-zinc-800 px-3 text-xs font-medium hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-40 transition-colors"
            >
              balanceOf
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm">Total Supply</span>
          <div className="flex items-center gap-2">
            <span className="text-sm font-mono">{totalSupply as bigint | undefined} {(tokenSymbol as string) ?? ""}</span>
            <button
              onClick={() => refetchSupply()}
              className="h-8 rounded-md bg-zinc-100 dark:bg-zinc-800 px-3 text-xs font-medium hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
            >
              totalSupply
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-1 border-t border-zinc-100 dark:border-zinc-800">
          <span className="text-sm">Check any address</span>
          <div className="flex gap-2">
            <input
              className="h-9 flex-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-transparent px-3 text-sm outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="0x…"
              value={lookupAddress}
              onChange={(e) => setLookupAddress(e.target.value)}
            />
            <button
              onClick={() => refetchLookup()}
              disabled={!isAddress(lookupAddress) || isLookupFetching}
              className="h-9 rounded-md bg-zinc-100 dark:bg-zinc-800 px-3 text-xs font-medium hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-40 transition-colors"
            >
              {isLookupFetching ? "…" : "balanceOf"}
            </button>
          </div>
          {lookupBalance !== undefined && (
            <p className="text-sm font-mono text-zinc-700 dark:text-zinc-300">
              {lookupBalance as bigint | undefined} {(tokenSymbol as string) ?? ""}
            </p>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Transfer</h3>
          {balance !== undefined && (
            <span className="text-xs text-zinc-400">
              Available: {balance as bigint} {(tokenSymbol as string) ?? ""}
            </span>
          )}
        </div>
        <input
          className="h-9 rounded-md border border-zinc-200 dark:border-zinc-700 bg-transparent px-3 text-sm outline-none focus:ring-1 focus:ring-blue-500"
          placeholder="Recipient address (0x…)"
          value={transferTo}
          onChange={(e) => setTransferTo(e.target.value)}
        />
        <div className="flex gap-2">
          <input
            className="h-9 flex-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-transparent px-3 text-sm outline-none focus:ring-1 focus:ring-blue-500"
            placeholder={`Amount (${(tokenSymbol as string) ?? "tokens"})`}
            value={transferAmount}
            onChange={(e) => { setTransferAmount(e.target.value); setTransferError(""); }}
          />
        </div>
        {transferError && <p className="text-xs text-red-500">{transferError}</p>}
        <button
          onClick={handleTransfer}
          disabled={!isConnected || isPending || isTxConfirming}
          className="h-11 rounded-lg bg-green-600 px-4 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-40 transition-colors"
        >
          {isPending || isTxConfirming ? "Confirming…" : "transfer"}
        </button>
      </div>

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 flex flex-col gap-3">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Approve</h3>
        <input
          className="h-9 rounded-md border border-zinc-200 dark:border-zinc-700 bg-transparent px-3 text-sm outline-none focus:ring-1 focus:ring-blue-500"
          placeholder="Spender address (0x…)"
          value={approveSpender}
          onChange={(e) => setApproveSpender(e.target.value)}
        />
        <input
          className="h-9 rounded-md border border-zinc-200 dark:border-zinc-700 bg-transparent px-3 text-sm outline-none focus:ring-1 focus:ring-blue-500"
          placeholder={`Amount (${(tokenSymbol as string) ?? "tokens"})`}
          value={approveAmount}
          onChange={(e) => setApproveAmount(e.target.value)}
        />
        <button
          onClick={handleApprove}
          disabled={!isConnected || isPending || isTxConfirming}
          className="h-11 rounded-lg bg-purple-600 px-4 text-sm font-medium text-white hover:bg-purple-700 disabled:opacity-40 transition-colors"
        >
          {isPending || isTxConfirming ? "Confirming…" : "approve"}
        </button>
      </div>

      {txHash && (
        <p className="text-xs text-zinc-500 break-all">
          {isTxSuccess ? "✓ Confirmed" : "Pending…"} — tx:{" "}
          <a
            href={`https://sepolia.etherscan.io/tx/${txHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            {txHash.slice(0, 10)}…
          </a>
        </p>
      )}
    </div>
  );
}
