import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Car, Edit3, Plus, Trash2, Users } from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api';
import { vehicleSchema } from '../shared/rules';
import { VEHICLE_TYPES, type ApiResponse, type VehicleDTO, type VehicleType } from '../shared/types';
import { useToastStore } from '../store/toastStore';
import { AppLayout } from '../components/layout/AppLayout';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

type VehicleFormValues = {
  brand: string;
  model: string;
  registrationNumber: string;
  vehicleType: VehicleType;
  color: string;
  totalSeats: number;
};

export function VehiclesPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [editingVehicle, setEditingVehicle] = useState<VehicleDTO | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<VehicleDTO | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const { data: vehicles = [], isLoading } = useQuery({
    queryKey: ['my-vehicles'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<{ vehicles: VehicleDTO[] }>>('/vehicles/my-vehicles');
      return res.data.data.vehicles;
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<VehicleFormValues>({
    resolver: zodResolver(vehicleSchema) as any,
    defaultValues: {
      brand: '',
      model: '',
      registrationNumber: '',
      vehicleType: 'SUV',
      color: '',
      totalSeats: 5,
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/vehicles/${id}`);
    },
    onSuccess: () => {
      pushToast('info', 'Vehicle removed');
      setConfirmDelete(null);
      queryClient.invalidateQueries({ queryKey: ['my-vehicles'] });
    },
    onError: (err) => {
      setConfirmDelete(null);
      pushToast('error', 'Cannot remove vehicle', getApiErrorMessage(err));
    },
  });

  const startEdit = (v: VehicleDTO) => {
    setEditingVehicle(v);
    setServerError(null);
    reset({
      brand: v.brand,
      model: v.model,
      registrationNumber: v.registrationNumber ?? '',
      vehicleType: v.vehicleType,
      color: v.color,
      totalSeats: v.totalSeats,
    });
  };

  const cancelEdit = () => {
    setEditingVehicle(null);
    setServerError(null);
    reset({
      brand: '',
      model: '',
      registrationNumber: '',
      vehicleType: 'SUV',
      color: '',
      totalSeats: 5,
    });
  };

  const onSubmit = async (values: VehicleFormValues) => {
    setServerError(null);
    try {
      if (editingVehicle) {
        await api.put(`/vehicles/${editingVehicle.id}`, values);
        pushToast('success', 'Vehicle updated');
      } else {
        await api.post('/vehicles', values);
        pushToast('success', 'Vehicle added', 'You can now use this vehicle when publishing rides.');
      }
      queryClient.invalidateQueries({ queryKey: ['my-vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['auth-me'] });
      cancelEdit();
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'Could not save vehicle.'));
    }
  };

  return (
    <AppLayout
      title="Vehicle Management"
      subtitle="Register and maintain the vehicles you drive on PILLION."
      primaryAction={{ label: 'Publish Ride', to: '/publish-ride' }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Add / Edit Vehicle Form */}
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-base font-bold text-[#102B3F] dark:text-white flex items-center gap-2">
              <Plus className="h-4 w-4 text-[#18A999]" aria-hidden="true" />
              <span>{editingVehicle ? 'Edit Vehicle' : 'Add a Vehicle'}</span>
            </h2>
            {editingVehicle && (
              <button
                type="button"
                onClick={cancelEdit}
                className="text-xs font-medium text-slate-500 hover:text-[#102B3F] dark:hover:text-white cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          {serverError && (
            <div
              role="alert"
              className="mb-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="veh-brand" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Brand
                </label>
                <input
                  id="veh-brand"
                  type="text"
                  {...register('brand')}
                  placeholder="Toyota"
                  className="w-full px-3 py-2 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white"
                />
                {errors.brand && <p className="text-xs text-red-600 mt-1">{errors.brand.message}</p>}
              </div>

              <div>
                <label htmlFor="veh-model" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Model
                </label>
                <input
                  id="veh-model"
                  type="text"
                  {...register('model')}
                  placeholder="RAV4 Hybrid"
                  className="w-full px-3 py-2 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white"
                />
                {errors.model && <p className="text-xs text-red-600 mt-1">{errors.model.message}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="veh-reg" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Registration number
              </label>
              <input
                id="veh-reg"
                type="text"
                {...register('registrationNumber')}
                placeholder="CA-8PLR-902"
                className="w-full px-3 py-2 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm font-mono uppercase text-[#102B3F] dark:text-white"
              />
              {errors.registrationNumber && (
                <p className="text-xs text-red-600 mt-1">{errors.registrationNumber.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="veh-type" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Vehicle type
                </label>
                <select
                  id="veh-type"
                  {...register('vehicleType')}
                  className="w-full px-3 py-2 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white"
                >
                  {VEHICLE_TYPES.map((vt) => (
                    <option key={vt.value} value={vt.value}>
                      {vt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="veh-color" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Color
                </label>
                <input
                  id="veh-color"
                  type="text"
                  {...register('color')}
                  placeholder="Midnight Blue"
                  className="w-full px-3 py-2 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white"
                />
                {errors.color && <p className="text-xs text-red-600 mt-1">{errors.color.message}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="veh-seats" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Total seating capacity
              </label>
              <input
                id="veh-seats"
                type="number"
                min={2}
                max={9}
                {...register('totalSeats', { valueAsNumber: true })}
                className="w-full px-3 py-2 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm font-mono tabular-nums text-[#102B3F] dark:text-white"
              />
              {errors.totalSeats && <p className="text-xs text-red-600 mt-1">{errors.totalSeats.message}</p>}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 rounded-xl bg-[#102B3F] hover:bg-[#1A3E59] dark:bg-[#18A999] dark:text-[#0B1620] text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting
                ? 'Saving...'
                : editingVehicle
                  ? 'Save Changes'
                  : 'Register Vehicle'}
            </button>
          </form>
        </section>

        {/* Registered Vehicles List */}
        <section className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-base font-bold text-[#102B3F] dark:text-white">
            Your registered vehicles ({vehicles.length})
          </h2>

          {isLoading ? (
            <div className="h-32 rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] animate-pulse" />
          ) : vehicles.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-10 text-center">
              <Car className="h-8 w-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-[#102B3F] dark:text-white">No vehicles yet</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Use the form on the left to add your car before publishing rides.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {vehicles.map((v) => (
                <div
                  key={v.id}
                  className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <h3 className="text-base font-bold text-[#102B3F] dark:text-white">
                      {v.brand} {v.model}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
                      <span className="font-mono font-semibold text-[#102B3F] dark:text-slate-200">
                        {v.registrationNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{v.vehicleType}</span>
                      <span aria-hidden="true">·</span>
                      <span>{v.color}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Users className="h-3 w-3" aria-hidden="true" />
                        {v.totalSeats} seats
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(v)}
                      aria-label={`Edit ${v.brand} ${v.model}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#1E3548] text-xs font-semibold text-[#102B3F] dark:text-white hover:bg-slate-50 dark:hover:bg-[#132636] cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(v)}
                      disabled={deleteMutation.isPending}
                      aria-label={`Delete ${v.brand} ${v.model}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Remove this vehicle?"
        description={
          confirmDelete
            ? `${confirmDelete.brand} ${confirmDelete.model} (${confirmDelete.registrationNumber ?? ''}) will be removed from your garage. Vehicles attached to active rides cannot be deleted.`
            : ''
        }
        confirmLabel="Remove Vehicle"
        pending={deleteMutation.isPending}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) deleteMutation.mutate(confirmDelete.id);
        }}
      />
    </AppLayout>
  );
}
