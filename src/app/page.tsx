import CalendarShell from "@/components/calendar/CalendarShell";

export default function HomePage() {
	return (
		<main className="w-full min-h-screen flex items-center justify-center">
			<div className="max-w-6xl">
				<CalendarShell />
			</div>
		</main>
	);
}