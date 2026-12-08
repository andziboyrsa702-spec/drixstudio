-- Keep the first browser-upload release within a predictable size and media-type envelope.
-- Resumable uploads for larger source files will be added with the background processing pipeline.
update storage.buckets
set file_size_limit = 104857600,
    allowed_mime_types = array[
      'video/mp4',
      'video/quicktime',
      'video/webm',
      'video/x-m4v',
      'audio/mpeg',
      'audio/mp4',
      'audio/aac',
      'audio/wav',
      'audio/x-wav',
      'audio/ogg',
      'audio/webm',
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif'
    ]
where id = 'project-media';
