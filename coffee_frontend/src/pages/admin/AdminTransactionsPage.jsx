import { use, useEffect,useState } from "react";
import { RefreshCw,Search,ShieldCheck,CheckCircle2,Clock,AlertCircle,ExternalLink,X,Coins, } from "lucide-react";
import toast from 'react-hot-toast';
import Swal from 'sweetalert2';
import { transactionApi } from "../../api/transaction.api";
import { shortenHash,formarDateTime } from "../../utils/format";

export default function AdminTransactionPage(){
    const [transactions, setTransactions] = useState([]);
    const[loading, setLoading] = useState([]);
    const[retryingId, setRetryingId] = useState([]);
    const[statusFilter, setStatusFilter] = useState('');
    const[typeFilter, setTypeFilter]  = useState('');
    const[searchHash, setSearchHash] = useState('');
    const[verifyData, setVerifyData] = useState('');
    const[verifying, setVerifying] = useState('');
    const fetchTransactions = async()=>{
        setLoading(true);
        try {
            const params = {};
            if(statusFilter)
        } catch (error) {
            
        }
    }
}