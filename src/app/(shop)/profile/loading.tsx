import ProfileSkeleton from "./_components/ProfileSkeleton";

export default function Loading() {
  return (
    <div className="container py-4 md:py-6">
      <ProfileSkeleton label="প্রোফাইল লোড হচ্ছে · Loading profile" />
    </div>
  );
}
