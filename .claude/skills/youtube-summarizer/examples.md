## Example Interactions

### Example 1: Successful Summary

**User Input:**
```
claude> summarize this youtube video https://youtu.be/example123
```

**Skill Response:** (shows progress bars through all 5 steps, then final formatted markdown summary)

### Example 2: Missing Dependency

**User Input:**
```
claude> summarize this youtube video https://youtu.be/abc123
```

**Skill Response:**
```
⚠️  youtube-transcript-api not installed

This skill requires the Python library 'youtube-transcript-api'.

Would you like me to install it now?
- [ ] Yes - Install with pip
- [ ] No - I'll install manually
```

**User selects "Yes":**
```bash
$ pip install youtube-transcript-api
Successfully installed youtube-transcript-api-0.6.1

✅ Installation complete! Proceeding with video summary...
```

### Example 3: Invalid URL

**User Input:**
```
claude> summarize youtube video www.youtube.com/some-video
```

**Skill Response:**
```
❌ Invalid YouTube URL format

Expected format examples:
- https://www.youtube.com/watch?v=VIDEO_ID
- https://youtu.be/VIDEO_ID

Please provide a valid YouTube video URL.
```