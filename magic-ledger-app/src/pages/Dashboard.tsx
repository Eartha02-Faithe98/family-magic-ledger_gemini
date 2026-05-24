import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import { Plus, Camera, LogOut } from 'lucide-react';

interface Household {
  id: number;
  name: string;
  invite_code: string;
}

interface Transaction {
  id: number;
  amount: number;
  description: string;
  date: string;
  category: string;
  is_public: boolean;
}

const Dashboard = () => {
  const [household, setHousehold] = useState<Household | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<{ total_expenses: number; categories: any }>({ total_expenses: 0, categories: {} });
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const navigate = useNavigate();

  // Household setup state
  const [householdName, setHouseholdName] = useState('');
  const [inviteCode, setInviteCode] = useState('');

  // Add Transaction State
  const [amountInput, setAmountInput] = useState('');
  const [desc, setDesc] = useState('');
  const [category] = useState('Food');
  const [isPublic, setIsPublic] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const hRes = await apiFetch('/households/me');
      if (hRes.ok) {
        setHousehold(await hRes.json());
        await loadTransactions();
      } else if (hRes.status === 404) {
        setHousehold(null);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const loadTransactions = async () => {
    const tRes = await apiFetch('/transactions');
    if (tRes.ok) setTransactions(await tRes.json());

    const sRes = await apiFetch('/reports/summary');
    if (sRes.ok) setSummary(await sRes.json());
  };

  const handleCreateHousehold = async () => {
    const res = await apiFetch('/households', {
      method: 'POST',
      body: JSON.stringify({ name: householdName }),
    });
    if (res.ok) fetchData();
  };

  const handleJoinHousehold = async () => {
    const res = await apiFetch(`/households/join/${inviteCode}`, { method: 'POST' });
    if (res.ok) fetchData();
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  const handleKeypad = (val: string) => {
    if (val === 'C') setAmountInput('');
    else if (val === '<') setAmountInput(prev => prev.slice(0, -1));
    else setAmountInput(prev => prev + val);
  };

  const submitTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amountInput) return;
    const res = await apiFetch('/transactions', {
      method: 'POST',
      body: JSON.stringify({
        amount: parseFloat(amountInput),
        description: desc,
        date: new Date().toISOString().split('T')[0],
        category,
        is_public: isPublic
      }),
    });
    if (res.ok) {
      setShowAddModal(false);
      setAmountInput('');
      setDesc('');
      loadTransactions();
    }
  };

  if (loading) return <div className="p-8 text-center">Loading...</div>;

  if (!household) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <div className="bg-white p-8 rounded-xl shadow-lg w-full max-w-md">
          <h2 className="text-xl font-bold mb-4">Welcome! Set up your household</h2>
          <div className="mb-6">
            <h3 className="font-semibold mb-2">Create New</h3>
            <input className="w-full border p-2 mb-2 rounded" placeholder="Family Name" value={householdName} onChange={e => setHouseholdName(e.target.value)} />
            <button onClick={handleCreateHousehold} className="w-full bg-blue-600 text-white p-2 rounded">Create</button>
          </div>
          <div className="border-t pt-4">
            <h3 className="font-semibold mb-2">Or Join Existing</h3>
            <input className="w-full border p-2 mb-2 rounded" placeholder="8-char Invite Code" value={inviteCode} onChange={e => setInviteCode(e.target.value)} />
            <button onClick={handleJoinHousehold} className="w-full bg-green-600 text-white p-2 rounded">Join</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto min-h-screen bg-gray-50 pb-20 relative shadow-xl overflow-hidden">
      {/* Header */}
      <header className="bg-blue-600 text-white p-4 flex justify-between items-center shadow-md">
        <div>
          <h1 className="text-lg font-bold">{household.name}</h1>
          <p className="text-xs opacity-80">Invite Code: {household.invite_code}</p>
        </div>
        <button onClick={handleLogout}><LogOut size={20} /></button>
      </header>

      {/* Summary */}
      <div className="p-4">
        <div className="bg-white p-4 rounded-xl shadow-sm mb-4">
          <h2 className="text-gray-500 text-sm">Total Expenses</h2>
          <p className="text-3xl font-bold">${summary.total_expenses.toFixed(2)}</p>
        </div>

        {/* Transactions */}
        <h3 className="font-bold text-gray-700 mb-2">Recent Transactions</h3>
        <div className="space-y-2">
          {transactions.map(t => (
            <div key={t.id} className="bg-white p-3 rounded-lg shadow-sm flex justify-between items-center">
              <div>
                <p className="font-semibold">{t.description || t.category}</p>
                <div className="flex gap-2 text-xs text-gray-500 mt-1">
                  <span>{t.date}</span>
                  <span className={t.is_public ? "text-blue-500" : "text-red-500"}>{t.is_public ? 'Public' : 'Private'}</span>
                </div>
              </div>
              <p className="font-bold text-lg text-red-500">-${Number(t.amount).toFixed(2)}</p>
            </div>
          ))}
          {transactions.length === 0 && <p className="text-gray-500 text-sm text-center py-4">No transactions yet.</p>}
        </div>
      </div>

      {/* Floating Action Buttons */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex gap-4 w-full max-w-md px-4 justify-center">
        <Link to="/scanner" className="bg-green-500 text-white p-4 rounded-full shadow-lg flex items-center justify-center hover:bg-green-600 transition-colors">
          <Camera size={24} />
        </Link>
        <button onClick={() => setShowAddModal(true)} className="bg-blue-600 text-white p-4 rounded-full shadow-lg flex items-center justify-center hover:bg-blue-700 transition-colors">
          <Plus size={24} />
        </button>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="absolute inset-0 bg-black/50 flex flex-col justify-end z-50">
          <div className="bg-white rounded-t-2xl p-4 animate-in slide-in-from-bottom">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-lg">Add Transaction</h3>
              <button onClick={() => setShowAddModal(false)} className="text-gray-500">Close</button>
            </div>
            
            <div className="text-4xl font-bold text-center mb-4 min-h-[48px]">
              ${amountInput || '0'}
            </div>

            <div className="flex gap-2 mb-4">
              <input type="text" placeholder="Description" className="flex-1 border p-2 rounded" value={desc} onChange={e => setDesc(e.target.value)} />
              <button 
                onClick={() => setIsPublic(!isPublic)}
                className={`px-3 py-2 rounded font-bold text-sm ${isPublic ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}`}
              >
                {isPublic ? 'PUBLIC' : 'PRIVATE'}
              </button>
            </div>

            {/* Custom Keypad */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              {['1','2','3','4','5','6','7','8','9','C','0','<'].map(key => (
                <button 
                  key={key} 
                  onClick={() => handleKeypad(key)}
                  className="bg-gray-100 p-4 rounded-lg text-xl font-bold hover:bg-gray-200 active:bg-gray-300"
                >
                  {key}
                </button>
              ))}
            </div>

            <button onClick={submitTransaction} className="w-full bg-blue-600 text-white p-3 rounded-xl font-bold text-lg">
              Save
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;