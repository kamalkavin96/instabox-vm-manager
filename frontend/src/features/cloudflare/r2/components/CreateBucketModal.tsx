import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { HardDrive, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCreateCloudflareR2BucketMutation } from '../api/cloudflareR2Api';

const createBucketSchema = z.object({
  bucketName: z
    .string()
    .min(3, 'Bucket name must be at least 3 characters')
    .max(63, 'Bucket name must be at most 63 characters')
    .regex(/^[a-z0-9][a-z0-9-]*[a-z0-9]$/, 'Invalid bucket name format'),
  location: z.string().optional(),
  jurisdiction: z.string().optional(),
});

type CreateBucketFormValues = z.infer<typeof createBucketSchema>;

interface CreateBucketModalProps {
  isOpen: boolean;
  onClose: () => void;
  accountId: string;
}

export function CreateBucketModal({ isOpen, onClose, accountId }: CreateBucketModalProps) {
  const [createBucket, { isLoading }] = useCreateCloudflareR2BucketMutation();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<CreateBucketFormValues>({
    resolver: zodResolver(createBucketSchema),
    defaultValues: {
      bucketName: '',
      location: '',
      jurisdiction: '',
    },
  });

  const onSubmit = async (data: CreateBucketFormValues) => {
    try {
      await createBucket({
        accountId,
        body: {
          bucketName: data.bucketName,
          location: data.location || undefined,
          jurisdiction: data.jurisdiction || undefined,
        },
      }).unwrap();
      toast.success(`R2 bucket "${data.bucketName}" created successfully`);
      reset();
      onClose();
    } catch (error: unknown) {
      const err = error as { data?: { message?: string } };
      toast.error(err?.data?.message || 'Failed to create R2 bucket');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HardDrive className="size-5 text-blue-500" />
            Create R2 Bucket
          </DialogTitle>
          <DialogDescription>
            Create a new S3-compatible R2 storage bucket in your Cloudflare account.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="bucketName">Bucket Name</Label>
            <Input
              id="bucketName"
              placeholder="my-r2-bucket"
              {...register('bucketName')}
            />
            {errors.bucketName && (
              <p className="text-xs text-destructive">{errors.bucketName.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="location">Location Hint (Optional)</Label>
            <Select
              onValueChange={(value) => setValue('location', value)}
              defaultValue={watch('location')}
            >
              <SelectTrigger>
                <SelectValue placeholder="Automatic (Default)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="automatic">Automatic</SelectItem>
                <SelectItem value="wnam">Western North America (wnam)</SelectItem>
                <SelectItem value="enam">Eastern North America (enam)</SelectItem>
                <SelectItem value="weur">Western Europe (weur)</SelectItem>
                <SelectItem value="eeur">Eastern Europe (eeur)</SelectItem>
                <SelectItem value="apac">Asia Pacific (apac)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="jurisdiction">Jurisdiction (Optional)</Label>
            <Select
              onValueChange={(value) => setValue('jurisdiction', value)}
              defaultValue={watch('jurisdiction')}
            >
              <SelectTrigger>
                <SelectValue placeholder="Standard (No restriction)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="standard">Standard</SelectItem>
                <SelectItem value="eu">European Union (eu)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <DialogFooter className="pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="size-4 animate-spin mr-2" />}
              Create Bucket
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
