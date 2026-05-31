import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Upload, Check, Clock, XCircle, ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface Plan {
  id: string;
  name: string;
  description: string;
  price: number;
  duration_days: number;
  job_posts_limit: number;
  featured_jobs_limit: number;
}

interface SubscriptionRequest {
  id: string;
  plan_id: string;
  payment_slip_url: string;
  payment_amount: number;
  payment_date: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_notes: string | null;
  created_at: string;
  subscription_plans: Plan;
}

export default function SubscriptionPurchase() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [requests, setRequests] = useState<SubscriptionRequest[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [paymentSlip, setPaymentSlip] = useState<File | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [plansData, requestsData] = await Promise.all([
        supabase.from('subscription_plans').select('*').eq('is_active', true).order('price'),
        supabase.from('subscription_requests').select('*, subscription_plans(*)').eq('user_id', profile?.id).order('created_at', { ascending: false })
      ]);

      if (plansData.data) setPlans(plansData.data);
      if (requestsData.data) setRequests(requestsData.data as SubscriptionRequest[]);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setPaymentSlip(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan || !paymentSlip || !profile) return;

    setSubmitting(true);
    try {
      const fileExt = paymentSlip.name.split('.').pop();
      const fileName = `${profile.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('payment-slips')
        .upload(fileName, paymentSlip);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('payment-slips')
        .getPublicUrl(fileName);

      const { error: insertError } = await supabase
        .from('subscription_requests')
        .insert({
          user_id: profile.id,
          plan_id: selectedPlan.id,
          payment_slip_url: publicUrl,
          payment_amount: parseInt(paymentAmount),
          payment_date: paymentDate,
        });

      if (insertError) throw insertError;

      alert('Subscription request submitted successfully! Admin will review your payment slip.');
      setSelectedPlan(null);
      setPaymentSlip(null);
      setPaymentAmount('');
      setPaymentDate('');
      await loadData();
    } catch (error: any) {
      console.error('Error submitting request:', error);
      alert(error.message || 'Failed to submit subscription request');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      pending: { icon: Clock, color: 'bg-yellow-100 text-yellow-800', label: 'Pending Review' },
      approved: { icon: Check, color: 'bg-green-100 text-green-800', label: 'Approved' },
      rejected: { icon: XCircle, color: 'bg-red-100 text-red-800', label: 'Rejected' },
    };
    const badge = badges[status as keyof typeof badges];
    const Icon = badge.icon;
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.color}`}>
        <Icon className="w-4 h-4 mr-1" />
        {badge.label}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <button
        onClick={() => navigate('/dashboard')}
        className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
      >
        <ArrowLeft className="w-5 h-5 mr-2" />
        Back to Dashboard
      </button>

      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Subscription Plans</h1>
        <p className="text-gray-600">Choose a plan and upload your payment slip to start posting jobs</p>
      </div>

      {requests.length > 0 && (
        <div className="mb-8 bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Your Subscription Requests</h2>
          </div>
          <div className="divide-y divide-gray-200">
            {requests.map((request) => (
              <div key={request.id} className="px-6 py-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900">{request.subscription_plans.name}</h3>
                    <p className="text-sm text-gray-500">Submitted on {new Date(request.created_at).toLocaleDateString()}</p>
                  </div>
                  {getStatusBadge(request.status)}
                </div>
                <div className="text-sm text-gray-600">
                  <p>Amount Paid: ${(request.payment_amount / 100).toFixed(2)}</p>
                  <p>Payment Date: {new Date(request.payment_date).toLocaleDateString()}</p>
                </div>
                {request.admin_notes && request.status === 'rejected' && (
                  <div className="mt-2 p-3 bg-red-50 rounded-md">
                    <p className="text-sm text-red-800">
                      <strong>Reason:</strong> {request.admin_notes}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className={`bg-white rounded-lg shadow-md p-6 cursor-pointer transition-all ${
              selectedPlan?.id === plan.id ? 'ring-2 ring-blue-500' : 'hover:shadow-lg'
            }`}
            onClick={() => setSelectedPlan(plan)}
          >
            <h3 className="text-xl font-bold text-gray-900 mb-2">{plan.name}</h3>
            <p className="text-gray-600 text-sm mb-4">{plan.description}</p>
            <div className="text-3xl font-bold text-gray-900 mb-4">
              ${(plan.price / 100).toFixed(2)}
              <span className="text-sm font-normal text-gray-500">/{plan.duration_days} days</span>
            </div>
            <ul className="space-y-2 text-sm text-gray-600">
              <li className="flex items-center">
                <Check className="w-4 h-4 text-green-500 mr-2" />
                {plan.job_posts_limit === -1 ? 'Unlimited' : plan.job_posts_limit} job posts
              </li>
              <li className="flex items-center">
                <Check className="w-4 h-4 text-green-500 mr-2" />
                {plan.featured_jobs_limit} featured jobs
              </li>
            </ul>
          </div>
        ))}
      </div>

      {selectedPlan && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center">
            <CreditCard className="w-6 h-6 mr-2" />
            Purchase {selectedPlan.name} Plan
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Payment Amount
              </label>
              <input
                type="number"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                placeholder={`${selectedPlan.price}`}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
              <p className="mt-1 text-sm text-gray-500">
                Enter the amount in cents (e.g., {selectedPlan.price} for ${(selectedPlan.price / 100).toFixed(2)})
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Payment Date
              </label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Upload Payment Slip
              </label>
              <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-gray-400">
                <div className="space-y-1 text-center">
                  <Upload className="mx-auto h-12 w-12 text-gray-400" />
                  <div className="flex text-sm text-gray-600">
                    <label className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500">
                      <span>Upload a file</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="sr-only"
                        required
                      />
                    </label>
                  </div>
                  <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
                  {paymentSlip && (
                    <p className="text-sm text-green-600">Selected: {paymentSlip.name}</p>
                  )}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
