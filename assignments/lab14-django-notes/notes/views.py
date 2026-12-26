from django.shortcuts import get_object_or_404, redirect, render
from .forms import NoteForm
from .models import Note


def note_list(request):
    if request.method == "POST":
        form = NoteForm(request.POST)
        if form.is_valid():
            form.save()
            return redirect("note_list")
    else:
        form = NoteForm()

    notes = Note.objects.order_by("-created", "-id")
    return render(request, "notes/notes.html", {"notes": notes, "form": form})


def delete_note(request, pk):
    note = get_object_or_404(Note, pk=pk)
    if request.method == "POST":
        note.delete()
    return redirect("note_list")


def note_detail(request, pk):
    note = get_object_or_404(Note, pk=pk)
    return render(request, "notes/note_detail.html", {"note": note})
