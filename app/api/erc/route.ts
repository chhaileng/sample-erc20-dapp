import Web3 from "web3"
import fs from "fs"

// web3
const web3 = new Web3(new Web3.providers.HttpProvider(String(process.env.NETWORK_URL)));
const rawKey = process.env.ADMIN_PRIVATE_KEY ?? '';
const privateKey = rawKey.startsWith('0x') ? rawKey : `0x${rawKey}`;
const account = web3.eth.accounts.privateKeyToAccount(privateKey);
web3.eth.defaultAccount = account.address;

// contract
const abi = fs.readFileSync('./myabi.json').toString();
const contractAddress = '0xAb1819D025EFb82E6D85d76A972319Fe222d816f';
const contract = new web3.eth.Contract(JSON.parse(abi).output.abi, contractAddress);

export async function GET() {
  const balance = await getBalanceOf('0x6A4869Af343cE6dE6eC1E000dfA0Bb597e262329')
  console.log(balance)
  // await transfer();
  return Response.json({ message: 'Hello World', balance: balance.toString() })
}

const getBalanceOf = async (address: string) => {
  const balance: number = await contract.methods.balanceOf(address).call();
  return balance;
}

const transfer = async () => {
  const invoke = contract.methods.transfer('0x6A4869Af343cE6dE6eC1E000dfA0Bb597e262329', 1);
  const [fee, gasPrice] = await Promise.all([
    invoke.estimateGas({ from: account.address }),
    web3.eth.getGasPrice(),
  ]);

  const createTxn = await web3.eth.accounts.signTransaction(
    {
      from: account.address,
      to: contractAddress,
      data: invoke.encodeABI(),
      gas: fee,
      gasPrice,
    },
    account.privateKey,
  );

  if (!createTxn.rawTransaction) throw new Error('Failed to sign transaction');

  const res = await web3.eth.sendSignedTransaction(createTxn.rawTransaction);
  console.log(`Tx successful with hash: ${res.transactionHash}`);
}

