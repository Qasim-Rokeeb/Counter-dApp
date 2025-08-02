import { useState, useEffect } from 'react';

const CounterDApp = () => {
    // State management
    const [count, setCount] = useState(0);
    const [isConnected, setIsConnected] = useState(false);
    const [account, setAccount] = useState('');
    const [provider, setProvider] = useState(null);
    const [contract, setContract] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [userStats, setUserStats] = useState({ increments: 0, decrements: 0 });
    const [isOwner, setIsOwner] = useState(false);
    const [resetValue, setResetValue] = useState('');

    // Contract configuration for Base Sepolia
    const CONTRACT_ADDRESS = "0x3C3076b21847c7f8916c7e7663727AC235eB5B5c"; // Replace with your deployed contract address
    const CONTRACT_ABI = [
        "function count() view returns (uint256)",
        "function increment() external",
        "function decrement() external",
        "function reset(uint256 _newCount) external",
        "function getCount() external view returns (uint256)",
        "function getUserStats(address _user) external view returns (uint256, uint256)",
        "function owner() view returns (address)",
        "event CounterIncremented(uint256 newCount, address indexed user)",
        "event CounterDecremented(uint256 newCount, address indexed user)",
        "event CounterReset(uint256 newCount, address indexed owner)"
    ];

    // Connect to MetaMask wallet
    const connectWallet = async () => {
        try {
            if (!window.ethereum) {
                alert('Please install MetaMask to use this dApp');
                return;
            }

            setIsLoading(true);
            
            // Request account access
            const accounts = await window.ethereum.request({
                method: 'eth_requestAccounts'
            });

            // Check if we're on Base Sepolia network
            const chainId = await window.ethereum.request({ method: 'eth_chainId' });
            if (chainId !== '0x14A34') { // Base Sepolia chain ID in hex
                try {
                    await window.ethereum.request({
                        method: 'wallet_switchEthereumChain',
                        params: [{ chainId: '0x14A34' }],
                    });
                } catch (switchError) {
                    // If network doesn't exist, add it
                    if (switchError.code === 4902) {
                        await window.ethereum.request({
                            method: 'wallet_addEthereumChain',
                            params: [{
                                chainId: '0x14A34',
                                chainName: 'Base Sepolia',
                                nativeCurrency: {
                                    name: 'ETH',
                                    symbol: 'ETH',
                                    decimals: 18
                                },
                                rpcUrls: ['https://sepolia.base.org'],
                                blockExplorerUrls: ['https://sepolia.basescan.org']
                            }]
                        });
                    }
                }
            }

            // Create provider and contract instance
            const web3Provider = new ethers.BrowserProvider(window.ethereum);
            const signer = await web3Provider.getSigner();
            const counterContract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

            setProvider(web3Provider);
            setContract(counterContract);
            setAccount(accounts[0]);
            setIsConnected(true);

            // Load initial data
            await loadContractData(counterContract, accounts[0]);

        } catch (error) {
            console.error('Failed to connect wallet:', error);
            alert('Failed to connect wallet. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    // Load contract data
    const loadContractData = async (contractInstance, userAccount) => {
        try {
            const currentCount = await contractInstance.getCount();
            const [increments, decrements] = await contractInstance.getUserStats(userAccount);
            const ownerAddress = await contractInstance.owner();
            
            setCount(Number(currentCount));
            setUserStats({
                increments: Number(increments),
                decrements: Number(decrements)
            });
            setIsOwner(ownerAddress.toLowerCase() === userAccount.toLowerCase());
        } catch (error) {
            console.error('Failed to load contract data:', error);
        }
    };

    // Increment counter
    const incrementCounter = async () => {
        if (!contract) return;
        
        try {
            setIsLoading(true);
            const tx = await contract.increment();
            await tx.wait();
            
            // Reload data after successful transaction
            await loadContractData(contract, account);
            
        } catch (error) {
            console.error('Failed to increment:', error);
            alert('Transaction failed. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    // Decrement counter
    const decrementCounter = async () => {
        if (!contract) return;
        
        try {
            setIsLoading(true);
            const tx = await contract.decrement();
            await tx.wait();
            
            // Reload data after successful transaction
            await loadContractData(contract, account);
            
        } catch (error) {
            console.error('Failed to decrement:', error);
            alert('Transaction failed. Counter cannot go below zero.');
        } finally {
            setIsLoading(false);
        }
    };

    // Reset counter (owner only)
    const resetCounter = async () => {
        if (!contract || !isOwner) return;
        
        const newValue = parseInt(resetValue);
        if (isNaN(newValue) || newValue < 0) {
            alert('Please enter a valid non-negative number');
            return;
        }
        
        try {
            setIsLoading(true);
            const tx = await contract.reset(newValue);
            await tx.wait();
            
            // Reload data after successful transaction
            await loadContractData(contract, account);
            setResetValue('');
            
        } catch (error) {
            console.error('Failed to reset:', error);
            alert('Transaction failed. Only owner can reset the counter.');
        } finally {
            setIsLoading(false);
        }
    };

    // Listen for account changes
    useEffect(() => {
        if (window.ethereum) {
            window.ethereum.on('accountsChanged', (accounts) => {
                if (accounts.length === 0) {
                    setIsConnected(false);
                    setAccount('');
                    setContract(null);
                    setProvider(null);
                } else {
                    setAccount(accounts[0]);
                    if (contract) {
                        loadContractData(contract, accounts[0]);
                    }
                }
            });
        }
    }, [contract]);

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4">
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-4">
                        Counter dApp
                    </h1>
                    <p className="text-gray-600 text-lg">
                        A decentralized counter on Base Sepolia testnet
                    </p>
                </div>

                {/* Main Content */}
                <div className="grid md:grid-cols-2 gap-8">
                    {/* Counter Display */}
                    <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
                        <div className="mb-6">
                            <div className="text-8xl md:text-9xl font-bold text-gray-800 mb-4 animate-pulse-slow">
                                {count}
                            </div>
                            <p className="text-gray-500 text-lg">Current Count</p>
                        </div>

                        {!isConnected ? (
                            <button
                                onClick={connectWallet}
                                disabled={isLoading}
                                className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-4 px-8 rounded-lg font-semibold text-lg hover:from-blue-600 hover:to-purple-700 transition-all duration-300 disabled:opacity-50 shadow-lg"
                            >
                                {isLoading ? 'Connecting...' : 'Connect Wallet'}
                            </button>
                        ) : (
                            <div className="space-y-4">
                                <div className="flex gap-4">
                                    <button
                                        onClick={incrementCounter}
                                        disabled={isLoading}
                                        className="flex-1 bg-green-500 text-white py-3 px-6 rounded-lg font-semibold hover:bg-green-600 transition-colors disabled:opacity-50 shadow-md"
                                    >
                                        + Increment
                                    </button>
                                    <button
                                        onClick={decrementCounter}
                                        disabled={isLoading || count === 0}
                                        className="flex-1 bg-red-500 text-white py-3 px-6 rounded-lg font-semibold hover:bg-red-600 transition-colors disabled:opacity-50 shadow-md"
                                    >
                                        - Decrement
                                    </button>
                                </div>
                                
                                {isOwner && (
                                    <div className="mt-6 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                                        <p className="text-yellow-800 font-semibold mb-3">Owner Controls</p>
                                        <div className="flex gap-2">
                                            <input
                                                type="number"
                                                value={resetValue}
                                                onChange={(e) => setResetValue(e.target.value)}
                                                placeholder="New value"
                                                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
                                                min="0"
                                            />
                                            <button
                                                onClick={resetCounter}
                                                disabled={isLoading || !resetValue}
                                                className="px-4 py-2 bg-yellow-500 text-white rounded-md hover:bg-yellow-600 transition-colors disabled:opacity-50"
                                            >
                                                Reset
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* User Stats and Info */}
                    <div className="space-y-6">
                        {/* Connection Status */}
                        <div className="bg-white rounded-2xl shadow-xl p-6">
                            <h3 className="text-xl font-semibold mb-4 text-gray-800">Connection Status</h3>
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-gray-600">Status:</span>
                                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                                        isConnected ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                    }`}>
                                        {isConnected ? 'Connected' : 'Disconnected'}
                                    </span>
                                </div>
                                {isConnected && (
                                    <>
                                        <div className="flex items-center justify-between">
                                            <span className="text-gray-600">Account:</span>
                                            <span className="text-sm font-mono bg-gray-100 px-2 py-1 rounded">
                                                {account.slice(0, 6)}...{account.slice(-4)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-gray-600">Role:</span>
                                            <span className={`px-2 py-1 rounded text-sm font-medium ${
                                                isOwner ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
                                            }`}>
                                                {isOwner ? 'Owner' : 'User'}
                                            </span>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* User Statistics */}
                        {isConnected && (
                            <div className="bg-white rounded-2xl shadow-xl p-6">
                                <h3 className="text-xl font-semibold mb-4 text-gray-800">Your Statistics</h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="text-center p-4 bg-green-50 rounded-lg">
                                        <div className="text-2xl font-bold text-green-600 mb-1">
                                            {userStats.increments}
                                        </div>
                                        <div className="text-sm text-green-700">Increments</div>
                                    </div>
                                    <div className="text-center p-4 bg-red-50 rounded-lg">
                                        <div className="text-2xl font-bold text-red-600 mb-1">
                                            {userStats.decrements}
                                        </div>
                                        <div className="text-sm text-red-700">Decrements</div>
                                    </div>
                                </div>
                                <div className="mt-4 text-center">
                                    <div className="text-lg font-semibold text-gray-700">
                                        Total Actions: {userStats.increments + userStats.decrements}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Instructions */}
                        <div className="bg-white rounded-2xl shadow-xl p-6">
                            <h3 className="text-xl font-semibold mb-4 text-gray-800">How to Use</h3>
                            <div className="space-y-3 text-gray-600">
                                <div className="flex items-start gap-3">
                                    <div className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold mt-0.5">1</div>
                                    <p>Connect your MetaMask wallet to Base Sepolia testnet</p>
                                </div>
                                <div className="flex items-start gap-3">
                                    <div className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold mt-0.5">2</div>
                                    <p>Click Increment (+) or Decrement (-) to change the counter</p>
                                </div>
                                <div className="flex items-start gap-3">
                                    <div className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold mt-0.5">3</div>
                                    <p>Your statistics will be tracked automatically</p>
                                </div>
                                <div className="flex items-start gap-3">
                                    <div className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold mt-0.5">4</div>
                                    <p>Contract owner can reset the counter to any value</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Loading Overlay */}
                {isLoading && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white rounded-lg p-6 text-center">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                            <p className="text-gray-700">Processing transaction...</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CounterDApp;